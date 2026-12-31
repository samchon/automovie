import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { isSagittalMirrorVec } from "../body-correctives/isSagittalMirrorVec";
import { mirrorBoneName } from "../body-correctives/mirrorBoneName";
import type { IWeighAuthoredSkinRowsInput } from "./IWeighAuthoredSkinRowsInput";
import { classifyOwner } from "./classifyOwner";
import { prepareLimbHinges } from "./prepareLimbHinges";
import { prepareTwistShares } from "./prepareTwistShares";

/** Maximum influences retained per vertex during direct weighting and smoothing. */
const MAX_INFLUENCES: number = 8;

/** A rigid plate stays locked through smoothing and bypasses twist splitting. */
const RIGID_PLATE: number = 2;

/** Smallest weight stored in 16-bit normalized skin weights. */
const RESOLUTION: number = 1 / 65535;

/** Stop a parent->child bar slightly short of the child joint, matching `skinBoneBars`. */
const JOINT_GAP: number = 0.01;

/**
 * Bind authored regions to their skeleton and pack twist shares and pivot carriers.
 * Rows keep at most eight influences after splitting a shaft's twist among its helpers.
 */
export function weighAuthoredSkinRows(
  input: IWeighAuthoredSkinRowsInput & {
    readonly basePaletteCount: number;
    readonly pivotCarriers: readonly number[];
  },
): {
  readonly boneIndices: number[];
  readonly weights: number[];
  readonly pivots: Int16Array;
  readonly borrowed: [];
} {
  const { wSlot, wVal, wLen, locked, readers, vertexCount, slotCount } =
    computeAuthoredSkinWeights(input);
  const { positions, basePaletteCount, pivotCarriers } = input;
  const slots: number = MAX_INFLUENCES;
  const totalSlots: number = slots * vertexCount;
  const boneIndices: number[] = new Array<number>(totalSlots).fill(0);
  const weights: number[] = new Array<number>(totalSlots).fill(0);
  const followed: Int16Array = new Int16Array(totalSlots).fill(-1);

  const values: Float64Array = new Float64Array(slotCount);
  const used: Int32Array = new Int32Array(slotCount);
  const vertexPlace: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
  let listed: number = 0;
  let sum: number = 0;

  const add = (slot: number, weight: number): void => {
    if (weight <= 0) return;
    if (values[slot] === 0) used[listed++] = slot;
    values[slot] = values[slot]! + weight;
    sum += weight;
  };

  const topSlot: Int16Array = new Int16Array(slots);
  const topVal: Float32Array = new Float32Array(slots);
  for (let v: number = 0; v < vertexCount; ++v) {
    const outBase: number = slots * v;
    if (locked[v] === RIGID_PLATE) {
      const plate: number = wSlot[outBase]!;
      const pivot: number = plate - basePaletteCount;
      if (pivot >= 0) {
        boneIndices[outBase] = pivotCarriers[pivot]!;
        followed[outBase] = pivot;
      } else {
        boneIndices[outBase] = plate;
      }
      weights[outBase] = 1;
      continue;
    }

    const len: number = wLen[v]!;
    let hasTwist: boolean = false;
    for (let k: number = 0; k < len; ++k) {
      if (readers[wSlot[outBase + k]!] !== undefined) {
        hasTwist = true;
        break;
      }
    }
    if (!hasTwist) {
      let rowSum: number = 0;
      let written: number = 0;
      for (let k: number = 0; k < len; ++k) {
        const w: number = wVal[outBase + k]!;
        if (w < RESOLUTION) continue;
        const slot: number = wSlot[outBase + k]!;
        const pivot: number = slot - basePaletteCount;
        if (pivot >= 0) {
          boneIndices[outBase + written] = pivotCarriers[pivot]!;
          followed[outBase + written] = pivot;
        } else {
          boneIndices[outBase + written] = slot;
        }
        weights[outBase + written] = w;
        rowSum += w;
        ++written;
      }
      if (written > 0 && Math.abs(rowSum - 1) > 1e-12) {
        const inv: number = 1 / rowSum;
        for (let k: number = 0; k < written; ++k) {
          weights[outBase + k] = weights[outBase + k]! * inv;
        }
      }
      continue;
    }

    listed = 0;
    sum = 0;
    const v3: number = 3 * v;
    vertexPlace.x = positions[v3]!;
    vertexPlace.y = positions[v3 + 1]!;
    vertexPlace.z = positions[v3 + 2]!;
    for (let k: number = 0; k < len; ++k) {
      const slot: number = wSlot[outBase + k]!;
      const weight: number = wVal[outBase + k]!;
      if (weight < RESOLUTION) continue;
      const share = readers[slot];
      if (share === undefined) add(slot, weight);
      else share.distribute(vertexPlace, weight, add);
    }
    if (listed <= slots && sum > 0) {
      const inv: number = Math.abs(sum - 1) <= 1e-12 ? 1 : 1 / sum;
      for (let k: number = 0; k < listed; ++k) {
        const slot: number = used[k]!;
        const w: number = values[slot]! * inv;
        values[slot] = 0;
        const pivot: number = slot - basePaletteCount;
        if (pivot >= 0) {
          boneIndices[outBase + k] = pivotCarriers[pivot]!;
          followed[outBase + k] = pivot;
        } else {
          boneIndices[outBase + k] = slot;
        }
        weights[outBase + k] = w;
      }
    } else if (sum > 0) {
      // More than 8 influences after twist splitting: keep top 8 and renormalize.
      const written: number = writeTopAccumulated(
        used,
        values,
        listed,
        1 / sum,
        topSlot,
        topVal,
        0,
      );
      for (let k: number = 0; k < listed; ++k) values[used[k]!] = 0;
      for (let k: number = 0; k < written; ++k) {
        const slot: number = topSlot[k]!;
        const pivot: number = slot - basePaletteCount;
        if (pivot >= 0) {
          boneIndices[outBase + k] = pivotCarriers[pivot]!;
          followed[outBase + k] = pivot;
        } else {
          boneIndices[outBase + k] = slot;
        }
        weights[outBase + k] = topVal[k]!;
      }
    } else {
      for (let k: number = 0; k < listed; ++k) values[used[k]!] = 0;
    }
  }
  return { boneIndices, weights, pivots: followed, borrowed: [] };
}

function computeAuthoredSkinWeights(input: IWeighAuthoredSkinRowsInput): {
  readonly wSlot: Int16Array;
  readonly wVal: Float32Array;
  readonly wLen: Uint8Array;
  readonly locked: Uint8Array;
  readonly readers: readonly (ReturnType<ReturnType<typeof prepareTwistShares>["get"]>)[];
  readonly vertexCount: number;
  readonly slotCount: number;
} {
  const {
    positions,
    indices,
    palette,
    rest,
    parents,
    helpers,
    given,
    ends,
    branches,
    held,
    rings,
    holds,
    plates,
    owners,
    coordinates,
    partners,
  } = input;

  const vertexCount: number = positions.length / 3;
  const slotCount: number = palette.length;
  const slotOf: Map<string, number> = new Map();
  for (let s: number = 0; s < slotCount; ++s) slotOf.set(palette[s]!, s);

  const helperSet: Set<string> = new Set();
  for (const h of helpers) {
    if (h.segmentTwist !== undefined) helperSet.add(h.bone);
  }

  // A region competes only with the bones in its own chain.
  const placeOf: Map<string, IAutoMovieVector3> = new Map();
  for (const b of rest) placeOf.set(b.bone, b.worldPosition);

  const mergedBranches: Map<
    string,
    readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[]
  > = new Map(branches ?? []);
  if (!mergedBranches.has("hips")) {
    const pelvis = buildAnalyticPelvisBranches(placeOf);
    if (pelvis.length > 0) mergedBranches.set("hips", pelvis);
  }

  const barCoords: Float64Array[] = new Array(slotCount);
  const barCounts: Int32Array = new Int32Array(slotCount);
  const boneAlpha: Float64Array = new Float64Array(slotCount);
  const boneEpsRatio: Float64Array = new Float64Array(slotCount);
  const rawBars: (readonly [IAutoMovieVector3, IAutoMovieVector3])[][] =
    Array.from({ length: slotCount }, () => []);

  const addBar = (
    bone: string,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    share: number,
  ): void => {
    const target: string = given.get(bone) ?? bone;
    const slot: number | undefined = slotOf.get(target);
    if (slot === undefined || helperSet.has(target)) return;
    const dx: number = to.x - from.x;
    const dy: number = to.y - from.y;
    const dz: number = to.z - from.z;
    const len: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (len <= 0) return;
    rawBars[slot]!.push([
      from,
      share === 1
        ? to
        : {
            x: from.x + dx * share,
            y: from.y + dy * share,
            z: from.z + dz * share,
          },
    ]);
  };

  for (const { bone, worldPosition } of rest) {
    if (given.has(bone) || helperSet.has(bone)) continue;
    const parent: string | null = parents.get(bone) ?? null;
    if (parent !== null) {
      const parentPos: IAutoMovieVector3 | undefined = placeOf.get(parent);
      if (parentPos !== undefined) {
        // The pelvic ring meets the femoral head medially; stopping the hips->UpperLeg
        // bar at 0.55 of the hip socket span lets UpperLeg carry the lateral trochanter
        // and anterior upper thigh cleanly (matching bone-heat hips/thigh weights without
        // pinching a ridge across the raised-thigh garment join).
        const share: number =
          parent === "hips" && bone.endsWith("UpperLeg") ? 0.55 : 1 - JOINT_GAP;
        addBar(parent, parentPos, worldPosition, share);
      }
    }
  }
  for (const { bone, worldPosition } of rest) {
    const endList: readonly IAutoMovieVector3[] | undefined = ends.get(bone);
    if (endList !== undefined && endList.length > 0) {
      for (let i: number = 0; i < endList.length; ++i) {
        addBar(bone, i === 0 ? worldPosition : endList[i - 1]!, endList[i]!, 1);
      }
    }
    const extra = mergedBranches.get(bone);
    if (extra !== undefined) {
      for (const [from, to] of extra) addBar(bone, from, to, 1);
    }
  }
  // Terminal bones without children or explicit ends (head, distal phalanges, feet/hands):
  // extend analytic segments along the bone's anatomical envelope so cranium/face and
  // fingertips sit squarely on their own bone rather than bleeding into the parent joint.
  for (const { bone, worldPosition } of rest) {
    if (given.has(bone) || helperSet.has(bone)) continue;
    const slot: number | undefined = slotOf.get(bone);
    if (slot === undefined) continue;
    if (rawBars[slot]!.length > 0) continue;
    const parent: string | null = parents.get(bone) ?? null;
    const parentPos: IAutoMovieVector3 | undefined =
      parent === null ? undefined : placeOf.get(parent);
    if (bone === "head") {
      // Superior cranial vault + anterior facial skeleton struts (+X forward, +Y up)
      // so face, nose, eyes and forehead stay solidly on `head` instead of pulling `neck`.
      rawBars[slot]!.push(
        [
          worldPosition,
          { x: worldPosition.x, y: worldPosition.y + 0.14, z: worldPosition.z },
        ],
        [
          worldPosition,
          { x: worldPosition.x + 0.095, y: worldPosition.y + 0.045, z: worldPosition.z },
        ],
      );
      continue;
    }
    if (parentPos !== undefined) {
      const dx: number = worldPosition.x - parentPos.x;
      const dy: number = worldPosition.y - parentPos.y;
      const dz: number = worldPosition.z - parentPos.z;
      const len: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const ext: number = bone.endsWith("Distal")
        ? Math.max(0.008, 0.75 * len)
        : Math.max(0.01, 0.45 * len);
      if (len > 1e-6) {
        const s: number = ext / len;
        rawBars[slot]!.push([
          worldPosition,
          {
            x: worldPosition.x + dx * s,
            y: worldPosition.y + dy * s,
            z: worldPosition.z + dz * s,
          },
        ]);
      } else {
        rawBars[slot]!.push([worldPosition, worldPosition]);
      }
    } else {
      rawBars[slot]!.push([worldPosition, worldPosition]);
    }
  }

  for (let s: number = 0; s < slotCount; ++s) {
    const list = rawBars[s]!;
    barCounts[s] = list.length;
    const flat: Float64Array = new Float64Array(list.length * 6);
    for (let i: number = 0; i < list.length; ++i) {
      const [a, b] = list[i]!;
      const o: number = i * 6;
      flat[o] = a.x;
      flat[o + 1] = a.y;
      flat[o + 2] = a.z;
      flat[o + 3] = b.x;
      flat[o + 4] = b.y;
      flat[o + 5] = b.z;
    }
    barCoords[s] = flat;
    const bName: string = palette[s]!;
    boneAlpha[s] = boneDecayAlpha(bName);
    const isMajorHinge: boolean =
      bName.endsWith("LowerArm") ||
      bName.endsWith("UpperArm") ||
      bName.endsWith("LowerLeg") ||
      bName.endsWith("UpperLeg");
    boneEpsRatio[s] = isMajorHinge ? 0.55 : 0.22;
  }

  // 2. Map every surface owner to its allowed bone slots, region group id, and side.
  const allBodySlots: Int32Array = new Int32Array(
    palette
      .map((_, s) => s)
      .filter((s) => !given.has(palette[s]!) && !helperSet.has(palette[s]!) && barCounts[s]! > 0),
  );
  const ownerSlots: Int32Array[] = new Array(owners.length);
  const ownerGroup: Int32Array = new Int32Array(owners.length);
  // Side per owner: 0 = midline, -1 = left, +1 = right.
  const ownerSide: Int8Array = new Int8Array(owners.length);
  // Region role flags per owner: 1 = trunk, 2 = arm, 4 = headMass, 8 = digit (finger/toe).
  const ownerFlags: Uint8Array = new Uint8Array(owners.length);
  // Digit index per owner (0..9 for fingers/toes, -1 otherwise) to prevent cross-digit bleed.
  const ownerDigitId: Int8Array = new Int8Array(owners.length).fill(-1);
  const groupIds: Map<string, number> = new Map();
  const groupIdOf = (key: string): number => {
    let id: number | undefined = groupIds.get(key);
    if (id === undefined) {
      id = groupIds.size;
      groupIds.set(key, id);
    }
    return id;
  };

  for (let o: number = 0; o < owners.length; ++o) {
    const name: string = owners[o]!;
    const mapped = mapOwnerToBones(name, palette, slotOf, given, helperSet, barCounts);
    ownerSlots[o] = mapped.slots.length > 0 ? mapped.slots : allBodySlots;
    ownerGroup[o] = groupIdOf(mapped.group);
    ownerSide[o] = mapped.side;
    ownerFlags[o] = mapped.flags;
    ownerDigitId[o] = mapped.digitId;
  }

  // Classify each palette slot's anatomical category for smooth hold & isolation masks.
  // Bitmask: 1 = left limb/digit/clavicle, 2 = right limb/digit/clavicle, 4 = arm/hand/finger,
  // 8 = leg/foot/toe, 16 = trunk, 32 = lowerArm (must not leak onto fingers), 64 = shoulder/clavicle.
  const slotFlags: Uint8Array = new Uint8Array(slotCount);
  const slotDigitId: Int8Array = new Int8Array(slotCount).fill(-1);
  const neckSlot: number = slotOf.get("neck") ?? -1;
  const headSlot: number = slotOf.get("head") ?? -1;
  for (let s: number = 0; s < slotCount; ++s) {
    const b: string = palette[s]!;
    let flags: number = 0;
    if (b.startsWith("left")) flags |= 1;
    else if (b.startsWith("right")) flags |= 2;
    if (b.endsWith("Shoulder")) flags |= 64;
    if (b.endsWith("LowerArm")) flags |= 32;
    if (
      b.endsWith("UpperArm") ||
      b.endsWith("LowerArm") ||
      b.endsWith("Hand") ||
      b.includes("Thumb") ||
      b.includes("Index") ||
      b.includes("Middle") ||
      b.includes("Ring") ||
      b.includes("Little")
    ) {
      flags |= 4;
    } else if (
      b.endsWith("UpperLeg") ||
      b.endsWith("LowerLeg") ||
      b.endsWith("Foot") ||
      b.endsWith("Toes") ||
      b.includes("Hallux") ||
      b.includes("Toe2") ||
      b.includes("Toe3") ||
      b.includes("Toe4") ||
      b.includes("Toe5")
    ) {
      flags |= 8;
    } else if (
      b === "hips" ||
      b === "spine" ||
      b === "chest" ||
      b === "upperChest" ||
      b === "neck" ||
      b === "head"
    ) {
      flags |= 16;
    }
    slotFlags[s] = flags;
    slotDigitId[s] = boneDigitId(b);
  }

  // Limit forearm influence beyond the wrist.
  const wristBounds: {
    readonly left: IPlaneBound | null;
    readonly right: IPlaneBound | null;
  } = {
    left: buildDistalPlane(placeOf.get("leftLowerArm"), placeOf.get("leftHand")),
    right: buildDistalPlane(placeOf.get("rightLowerArm"), placeOf.get("rightHand")),
  };
  const headPos: IAutoMovieVector3 | undefined = placeOf.get("head");
  const neckPos: IAutoMovieVector3 | undefined = placeOf.get("neck");
  const headBaseY: number = headPos !== undefined ? headPos.y : Infinity;
  const neckBaseY: number = neckPos !== undefined ? neckPos.y : Infinity;
  // All trunk owners use the same candidate bones. A supplied rig can
  // give either joint to another carrier, leaving no separate pair.
  const cervical = headBaseY > neckBaseY && headBaseY !== Infinity &&
    ownerSlots.some((slots, i) => (ownerFlags[i]! & 1) !== 0 && slots.includes(headSlot) && slots.includes(neckSlot));
  const chestSlot: number = slotOf.get("chest") ?? -1;

  // Derive chest/hips/arm hold heights from explicit `holds`, `rings.bones`, or skeleton.
  let chestHoldY: number = -Infinity;
  let hipsHoldY: number = Infinity;
  let leftArmHoldY: number = -Infinity;
  let rightArmHoldY: number = -Infinity;
  if (holds !== undefined && holds.length > 0 && vertexCount > 0) {
    let ground: number = Infinity;
    for (let i: number = 1; i < positions.length; i += 3) {
      const y: number = positions[i]!;
      if (y < ground) ground = y;
    }
    for (const h of holds) {
      const y: number = ground + h.height;
      if (h.bone === "chest") chestHoldY = y;
      else if (h.bone === "hips") hipsHoldY = y;
      else if (h.bone === "leftUpperArm") leftArmHoldY = y;
      else if (h.bone === "rightUpperArm") rightArmHoldY = y;
    }
  } else if (rings !== undefined && rings.bones.size > 0) {
    let chestSum: number = 0;
    let chestCnt: number = 0;
    let hipsSum: number = 0;
    let hipsCnt: number = 0;
    let lArmSum: number = 0;
    let lArmCnt: number = 0;
    let rArmSum: number = 0;
    let rArmCnt: number = 0;
    for (const [v, bone] of rings.bones) {
      const y: number = positions[3 * v + 1]!;
      if (bone === "chest") {
        chestSum += y;
        ++chestCnt;
      } else if (bone === "hips") {
        hipsSum += y;
        ++hipsCnt;
      } else if (bone === "leftUpperArm") {
        lArmSum += y;
        ++lArmCnt;
      } else if (bone === "rightUpperArm") {
        rArmSum += y;
        ++rArmCnt;
      }
    }
    if (chestCnt > 0) chestHoldY = chestSum / chestCnt;
    if (hipsCnt > 0) hipsHoldY = hipsSum / hipsCnt;
    if (lArmCnt > 0) leftArmHoldY = lArmSum / lArmCnt;
    if (rArmCnt > 0) rightArmHoldY = rArmSum / rArmCnt;
  }
  const chestPos: IAutoMovieVector3 | undefined = placeOf.get("chest");
  const hipsPos: IAutoMovieVector3 | undefined = placeOf.get("hips");
  const spinePos: IAutoMovieVector3 | undefined = placeOf.get("spine");
  const leftArmPos: IAutoMovieVector3 | undefined = placeOf.get("leftUpperArm");
  const leftLegPos: IAutoMovieVector3 | undefined = placeOf.get("leftUpperLeg");
  if (chestHoldY === -Infinity && chestPos !== undefined && leftArmPos !== undefined) {
    chestHoldY = chestPos.y + 0.55 * (leftArmPos.y - chestPos.y);
  }
  if (hipsHoldY === Infinity && hipsPos !== undefined && spinePos !== undefined) {
    hipsHoldY = hipsPos.y + 0.55 * (spinePos.y - hipsPos.y);
  }
  // Scale-invariant anatomical transition bands derived from the skeleton's own proportions
  // so every joint collar behaves identically across child, small adult, and heavy adult builds.
  const shoulderLat: number = Math.max(
    0.05,
    Math.abs(leftArmPos !== undefined ? leftArmPos.z : 0.16),
  );
  const hipLat: number = Math.max(
    0.03,
    Math.abs(leftLegPos !== undefined ? leftLegPos.z : 0.08),
  );
  const legJointY: number = leftLegPos !== undefined ? leftLegPos.y : (hipsPos?.y ?? 0.85);
  const armBand: number = clamp(0.24 * shoulderLat, 0.020, 0.044);
  const legBand: number = clamp(0.35 * hipLat, 0.016, 0.034);

  // The section, bone weights and seam all use the same owner per vertex.
  const vertexOwner = new Int32Array(vertexCount);
  for (let v = 0; v < vertexCount; ++v) vertexOwner[v] = coordinates[3 * v]!;
  // A hinge needs its section before scoring. The same triangles also
  // give the seam seeds and degrees used by the later diffusion.
  const seams = groupIds.size > 1 && indices.length !== 0
    ? prepareSeamSurvey(positions, vertexOwner, ownerGroup, ownerFlags)
    : undefined;
  const hinges = prepareLimbHinges(input, placeOf, slotOf, vertexOwner, seams?.visit);
  // A unilateral change can move the section while leaving the joint
  // centres and some vertex pairs unchanged.
  const pairedBand: boolean =
    partners !== undefined && partners.length === vertexCount &&
    leftArmHoldY === rightArmHoldY && hinges.every((hinge, o): boolean => {
      if (!hinge) return true;
      const other = hinges.find((h, i): boolean =>
        h !== undefined && ownerFlags[o] === ownerFlags[i] &&
        ownerSide[o] === -ownerSide[i]!,
      );
      return other !== undefined && isSagittalMirrorVec(hinge.normal, other.normal, 0) &&
        hinge.radius === other.radius &&
        hinge.scale === other.scale && hinge.distal === other.distal &&
        hinge.proximal === other.proximal;
    });
  const mirrorSlot: Int16Array | null = pairedBand
    ? buildMirrorSlotMap(palette, placeOf, slotOf, rawBars)
    : null;

  const wSlot: Int16Array = new Int16Array(vertexCount * MAX_INFLUENCES);
  const wVal: Float32Array = new Float32Array(vertexCount * MAX_INFLUENCES);
  const wLen: Uint8Array = new Uint8Array(vertexCount);
  const locked: Uint8Array = new Uint8Array(vertexCount);
  const plateRows = new Map<number, number[]>();

  const localD2: Float64Array = new Float64Array(slotCount);
  const localScore: Float64Array = new Float64Array(slotCount);
  let midline: Float64Array | undefined;
  let active: Int32Array | undefined;

  for (let v: number = 0; v < vertexCount; ++v) {
    const oIdx: number = vertexOwner[v]!;
    const plate: number = plates[v]!;
    if (plate >= 0) {
      locked[v] = RIGID_PLATE;
      const rows: number[] | undefined = plateRows.get(plate);
      if (rows) rows.push(v);
      else plateRows.set(plate, [v]);
    }
    const heldSlot: number | undefined = held.get(v);
    if (heldSlot !== undefined) {
      const base: number = v * MAX_INFLUENCES;
      wSlot[base] = heldSlot;
      wVal[base] = 1;
      wLen[v] = 1;
      if (plate < 0) locked[v] = 1;
      continue;
    }
    if (mirrorSlot !== null) {
      const p: number = partners![v]!;
      if (
        p >= 0 &&
        p < v &&
        partners![p] === v &&
        locked[v] === 0 &&
        locked[p] === 0 &&
        ownerSide[oIdx] === -ownerSide[vertexOwner[p]!]! &&
        ownerFlags[oIdx] === ownerFlags[vertexOwner[p]!] &&
        ownerDigitId[oIdx] === ownerDigitId[vertexOwner[p]!] &&
        isMirroredPosition(positions, v, p)
      ) {
        const srcBase: number = p * MAX_INFLUENCES;
        const dstBase: number = v * MAX_INFLUENCES;
        const len: number = wLen[p]!;
        wLen[v] = len;
        for (let k: number = 0; k < len; ++k) {
          wSlot[dstBase + k] = mirrorSlot[wSlot[srcBase + k]!]!;
          wVal[dstBase + k] = wVal[srcBase + k]!;
        }
        continue;
      }
    }
    const px: number = positions[3 * v]!;
    const py: number = positions[3 * v + 1]!;
    const pz: number = positions[3 * v + 2]!;
    const chain: Int32Array = ownerSlots[oIdx] ?? allBodySlots;
    const n: number = chain.length;
    if (n === 1) {
      const base: number = v * MAX_INFLUENCES;
      wSlot[base] = chain[0]!;
      wVal[base] = 1;
      wLen[v] = 1;
      continue;
    }
    const hinge = hinges[oIdx];
    let upperShare: number = 0;
    let lowerShare: number = 0;
    let outerShare: number = 1;
    if (hinge) {
      const { joint, normal, upper, lower, proximal, distal, radius, scale } = hinge;
      const dx: number = px - joint.x;
      const dy: number = py - joint.y;
      const dz: number = pz - joint.z;
      const along: number = dx * normal.x + dy * normal.y + dz * normal.z;
      // A strand without incident faces has no section. Use its distance
      // to the bisector normal as the local radius of the strand.
      const depth: number = radius || Math.sqrt(Math.max(0,
        dx * dx + dy * dy + dz * dz - along * along,
      ));
      const half: number = scale * depth;
      lowerShare = half === 0 ? (along === 0 ? 0.5 : along > 0 ? 1 : 0)
        : smoothRamp(-half, half, along);
      upperShare = 1 - lowerShare;
      // The neighbouring joint takes over on its own half of the shaft.
      // Blend the two distributions continuously if their supports overlap.
      const span: number = along < 0 ? proximal : distal;
      outerShare = smoothRamp(span / 2, span, Math.abs(along));
      if (outerShare === 0 || chain.length === 2) {
        const base: number = v * MAX_INFLUENCES;
        let count: number = 0;
        if (upperShare >= RESOLUTION) {
          wSlot[base] = upper;
          wVal[base] = upperShare;
          ++count;
        }
        if (lowerShare >= RESOLUTION) {
          wSlot[base + count] = lower;
          wVal[base + count] = lowerShare;
          ++count;
        }
        if (count === 1) wVal[base] = 1;
        wLen[v] = count;
        continue;
      }
    }
    let minD2: number = Infinity;
    for (let i: number = 0; i < n; ++i) {
      const s: number = chain[i]!;
      const d2: number = pointToBarsDist2(px, py, pz, barCoords[s]!, barCounts[s]!);
      localD2[i] = d2;
      if (d2 < minD2) minD2 = d2;
    }
    let sum: number = 0;
    const oFlags: number = ownerFlags[oIdx]!;
    const isTrunkOwner: boolean = (oFlags & 1) !== 0;
    const isArmOwner: boolean = (oFlags & 2) !== 0;
    const isHeadMass: boolean = (oFlags & 4) !== 0;
    const isLegOwner: boolean = (oFlags & 16) !== 0;
    const wristPlane: IPlaneBound | null = isArmOwner
      ? (ownerSide[oIdx]! < 0 ? wristBounds.left : wristBounds.right)
      : null;
    const trunkArmRamp: number =
      isTrunkOwner && chestHoldY !== -Infinity
        ? smoothRamp(chestHoldY - armBand, chestHoldY + armBand, py)
        : 1;
    const trunkLegRamp: number =
      isTrunkOwner && hipsHoldY !== Infinity
        ? smoothRamp(hipsHoldY + 0.012, hipsHoldY - legBand, py)
        : 1;
    const armHoldYVal: number = ownerSide[oIdx]! < 0 ? leftArmHoldY : rightArmHoldY;
    const armTrunkRamp: number =
      isArmOwner && armHoldYVal !== -Infinity
        ? smoothRamp(armHoldYVal - 0.5 * armBand, armHoldYVal + armBand, py)
        : 1;
    // Shared C1 groin midline taper across BOTH trunk and leg owners near the crotch:
    // reaches 1.0 at the actual crotch height (~legJointY - 0.85 * hipLat) so the
    // perineal/pubic midline (z = 0) follows `hips` cleanly with zero discontinuity
    // across the trunk<->leg seam, while releasing below the crotch for heavy builds.
    const groinProximity: number =
      isTrunkOwner || isLegOwner
        ? smoothRamp(legJointY - 1.85 * hipLat, legJointY - 0.85 * hipLat, py)
        : 0;
    const shoulderNeckFade: number =
      isTrunkOwner && neckBaseY !== Infinity
        ? smoothRamp(neckBaseY + 0.012, neckBaseY - 0.032, py)
        : 1;
    const rLocal: number = Math.sqrt(minD2);
    let distalSide: boolean = false;
    for (let i: number = 0; i < n; ++i) {
      const s: number = chain[i]!;
      // A chain is ordered from the girdle to the wrist or ankle. An outer
      // distribution has no support across its own elbow or knee.
      if (hinge) {
        if (s === hinge.lower) distalSide = true;
        if (distalSide === (upperShare > lowerShare)) {
          localScore[s] = 0;
          continue;
        }
      }
      const excess: number = localD2[i]! - minD2;
      const decay: number = boneAlpha[s]! * rLocal;
      const eps: number = boneEpsRatio[s]! * decay;
      const axial: number = Math.sqrt(excess + eps * eps) - eps;
      const arg: number = excess === 0 ? 0 : axial / decay;
      let sc: number = arg === 0 ? 1 : arg > 14 ? 0 : AutoMovieGeometryMath.exp(-arg);
      if (sc > 0) {
        const sf: number = slotFlags[s]!;
        if (isTrunkOwner) {
          if ((sf & 64) !== 0) {
            // Clavicle/shoulder stays on its own lateral chest side and fades below neck base
            // so opposite-arm swing never twists or folds the neck.
            const sideRamp: number =
              (sf & 1) !== 0
                ? smoothRamp(0, -0.38 * shoulderLat, pz)
                : (sf & 2) !== 0
                  ? smoothRamp(0, 0.38 * shoulderLat, pz)
                  : 1;
            sc *= sideRamp * shoulderNeckFade;
          } else if ((sf & 4) !== 0) {
            // Smooth C1 ramp from 0 across the medial/central breast & sternum (|z| <= 0.52*shoulderLat)
            // and below chestHoldY up into the lateral axilla/deltoid collar.
            const sideRamp: number =
              (sf & 1) !== 0
                ? smoothRamp(-0.52 * shoulderLat, -0.92 * shoulderLat, pz)
                : (sf & 2) !== 0
                  ? smoothRamp(0.52 * shoulderLat, 0.92 * shoulderLat, pz)
                  : 1;
            sc *= trunkArmRamp * sideRamp;
          } else if ((sf & 8) !== 0) {
            // Smooth C1 ramp from 0 at the pubic/perineal midline (z = 0) and above hipsHoldY
            // down into the hip/gluteal collar, matching `leg` seamlessly at the groin.
            const latRamp: number =
              (sf & 1) !== 0
                ? smoothRamp(0, -0.60 * hipLat, pz)
                : (sf & 2) !== 0
                  ? smoothRamp(0, 0.60 * hipLat, pz)
                  : 1;
            const midRamp: number = (1 - groinProximity) + groinProximity * latRamp;
            sc *= trunkLegRamp * midRamp;
          }
        } else if (isLegOwner && (sf & 8) !== 0 && groinProximity > 0) {
          const latRamp: number =
            (sf & 1) !== 0
              ? smoothRamp(0, -0.60 * hipLat, pz)
              : (sf & 2) !== 0
                ? smoothRamp(0, 0.60 * hipLat, pz)
                : 1;
          sc *= (1 - groinProximity) + groinProximity * latRamp;
        } else if (isArmOwner) {
          if ((sf & 16) !== 0) {
            sc *= armTrunkRamp;
          } else if (wristPlane !== null && (sf & 32) !== 0) {
            const pastWrist: number =
              (px - wristPlane.ox) * wristPlane.dx +
              (py - wristPlane.oy) * wristPlane.dy +
              (pz - wristPlane.oz) * wristPlane.dz;
            if (pastWrist > 0) sc *= smoothRamp(0.035, 0.0, pastWrist);
          }
        } else if (isHeadMass) {
          if (s === neckSlot && headBaseY !== Infinity) {
            // On `head.mass`, fade `neck` smoothly to 0 above the skull base (`head.y`)
            // so face, eyes, eyelids and cranium follow `head` rigidly.
            sc *= smoothRamp(headBaseY + 0.005, headBaseY - 0.035, py);
          } else if (s === chestSlot && neckBaseY !== Infinity) {
            // Keep `chest` continuous across the trunk<->head.mass neck seam, fading cleanly above neck base.
            sc *= smoothRamp(neckBaseY + 0.035, neckBaseY - 0.015, py);
          }
        }
      }
      localScore[s] = sc;
      sum += sc;
    }
    // Only skin on the head can follow the jaw directly. The terminal
    // jaw bar also belongs to the skull during scoring. On the trunk,
    // carry that support through the neck before releasing it to the
    // head over the fitted cervical span. Keep the chain's total score.
    if (isTrunkOwner && cervical && py < headBaseY) {
      const held = localScore[headSlot]! * smoothRamp(headBaseY, neckBaseY, py);
      localScore[headSlot] = localScore[headSlot]! - held;
      localScore[neckSlot] = localScore[neckSlot]! + held;
    }
    const base: number = v * MAX_INFLUENCES;
    if (hinge) {
      const amount: number = sum > 0 ? outerShare : 0;
      const factor: number = sum > 0 ? amount / sum : 0;
      for (let i: number = 0; i < n; ++i) {
        const slot: number = chain[i]!;
        const inner: number = slot === hinge.upper ? upperShare : slot === hinge.lower ? lowerShare : 0;
        localScore[slot] = localScore[slot]! * factor + (1 - amount) * inner;
      }
      sum = 1;
    }
    if (sum <= 0) {
      wSlot[base] = isHeadMass && headSlot >= 0 ? headSlot : chain[0]!;
      wVal[base] = 1;
      wLen[v] = 1;
    } else {
      const invSum: number = 1 / sum;
      wLen[v] = writeTopAccumulated(
        chain,
        localScore,
        n,
        invSum,
        wSlot,
        wVal,
        base,
      );
    }
    if (mirrorSlot && partners![v] === v && pz === 0 && ownerSide[oIdx] === 0 && !locked[v]) {
      wLen[v] = balanceMidline(
        mirrorSlot, wSlot, wVal, base, wLen[v]!,
        midline ??= new Float64Array(slotCount),
        active ??= new Int32Array(slotCount),
      );
    }
  }

  // A reflected point can share the initial distances, but a neighbouring
  // hold, edit or different triangulation can change just one seam.
  if (seams) smoothJointAndSeamBands({
    positions,
    indices,
    vertexCount,
    slotCount,
    vertexOwner,
    seams,
    ownerSide,
    ownerFlags,
    ownerDigitId,
    slotFlags,
    slotDigitId,
    locked,
    chestHoldY,
    hipsHoldY,
    leftArmHoldY,
    rightArmHoldY,
    armBand,
    shoulderLat,
    hipLat,
    legJointY,
    wSlot,
    wVal,
    wLen,
  });

  // Reuse the scoring buffer now that all point weights are final.
  for (const rows of plateRows.values())
    bindPlate(rows, localScore, wSlot, wVal, wLen);
  const twists: ReturnType<typeof prepareTwistShares> = prepareTwistShares(
    rest,
    helpers,
    slotOf,
  );
  const readers = palette.map((joint) => twists.get(joint));
  return { wSlot, wVal, wLen, locked, readers, vertexCount, slotCount };
}

interface ISeamSurvey {
  readonly dist: Int8Array;
  readonly hopCap: Uint8Array;
  readonly rawStart: Int32Array;
  majorEdgeCount: number;
  majorEdgeSum: number;
  readonly visit: (a: number, b: number, c: number) => void;
}

function prepareSeamSurvey(
  positions: ArrayLike<number>,
  vertexOwner: Int32Array,
  ownerGroup: Int32Array,
  ownerFlags: Uint8Array,
): ISeamSurvey {
  const vertexCount: number = vertexOwner.length;
  const dist: Int8Array = new Int8Array(vertexCount).fill(-1);
  const hopCap: Uint8Array = new Uint8Array(vertexCount);
  const rawStart: Int32Array = new Int32Array(vertexCount + 1);
  const survey: ISeamSurvey = {
    dist, hopCap, rawStart, majorEdgeCount: 0, majorEdgeSum: 0, visit,
  };
  return survey;

  function visit(a: number, b: number, c: number): void {
    rawStart[a + 1]! += 2;
    rawStart[b + 1]! += 2;
    rawStart[c + 1]! += 2;
    const oa: number = vertexOwner[a]!;
    const ob: number = vertexOwner[b]!;
    const oc: number = vertexOwner[c]!;
    const ga: number = ownerGroup[oa]!;
    const gb: number = ownerGroup[ob]!;
    const gc: number = ownerGroup[oc]!;
    if (ga !== gb) {
      const fine: boolean = ((ownerFlags[oa]! | ownerFlags[ob]!) & 8) !== 0;
      const cap: number = fine ? 2 : 5;
      dist[a] = 0;
      dist[b] = 0;
      if (cap > hopCap[a]!) hopCap[a] = cap;
      if (cap > hopCap[b]!) hopCap[b] = cap;
      if (!fine) {
        survey.majorEdgeSum += edgeLen(positions, a, b);
        ++survey.majorEdgeCount;
      }
    }
    if (gb !== gc) {
      const fine: boolean = ((ownerFlags[ob]! | ownerFlags[oc]!) & 8) !== 0;
      const cap: number = fine ? 2 : 5;
      dist[b] = 0;
      dist[c] = 0;
      if (cap > hopCap[b]!) hopCap[b] = cap;
      if (cap > hopCap[c]!) hopCap[c] = cap;
      if (!fine) {
        survey.majorEdgeSum += edgeLen(positions, b, c);
        ++survey.majorEdgeCount;
      }
    }
    if (gc !== ga) {
      const fine: boolean = ((ownerFlags[oc]! | ownerFlags[oa]!) & 8) !== 0;
      const cap: number = fine ? 2 : 5;
      dist[c] = 0;
      dist[a] = 0;
      if (cap > hopCap[c]!) hopCap[c] = cap;
      if (cap > hopCap[a]!) hopCap[a] = cap;
      if (!fine) {
        survey.majorEdgeSum += edgeLen(positions, c, a);
        ++survey.majorEdgeCount;
      }
    }
  }
}

/**
 * Smooth weights over all region-transition collars and interior joint-blend bands
 * via flat typed-array Jacobi Laplacian passes (harmonic surface diffusion).
 */
function smoothJointAndSeamBands(args: {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  readonly vertexCount: number;
  readonly slotCount: number;
  readonly vertexOwner: Int32Array;
  readonly seams: ISeamSurvey;
  readonly ownerSide: Int8Array;
  readonly ownerFlags: Uint8Array;
  readonly ownerDigitId: Int8Array;
  readonly slotFlags: Uint8Array;
  readonly slotDigitId: Int8Array;
  readonly locked: Uint8Array;
  readonly chestHoldY: number;
  readonly hipsHoldY: number;
  readonly leftArmHoldY: number;
  readonly rightArmHoldY: number;
  readonly armBand: number;
  readonly shoulderLat: number;
  readonly hipLat: number;
  readonly legJointY: number;
  readonly wSlot: Int16Array;
  readonly wVal: Float32Array;
  readonly wLen: Uint8Array;
}): void {
  const {
    positions,
    indices,
    vertexCount,
    slotCount,
    vertexOwner,
    seams,
    ownerSide,
    ownerFlags,
    ownerDigitId,
    slotFlags,
    slotDigitId,
    locked,
    chestHoldY,
    hipsHoldY,
    leftArmHoldY,
    rightArmHoldY,
    armBand,
    shoulderLat,
    hipLat,
    legJointY,
    wSlot,
    wVal,
    wLen,
  } = args;

  const indexCount: number = indices.length;
  if (indexCount === 0 || vertexCount === 0) return;

  const { dist, hopCap, rawStart, majorEdgeCount, majorEdgeSum } = seams;
  if (majorEdgeCount === 0 && !hopCap.some((cap): boolean => cap !== 0)) return;
  const meanMajorEdge: number =
    majorEdgeCount > 0 ? Math.max(0.002, majorEdgeSum / majorEdgeCount) : 0.008;
  const maxMajorHops: number = Math.max(3, Math.min(5, Math.round(0.032 / meanMajorEdge)));
  const passes: number = Math.max(5, Math.min(8, Math.round(0.045 / meanMajorEdge)));

  // Step B: Build symmetric undirected CSR adjacency list and deduplicate lazily
  // only for vertices visited by the seam-collar BFS (skipping ~88% of mesh vertices).
  for (let v: number = 0; v < vertexCount; ++v) rawStart[v + 1]! += rawStart[v]!;
  const rawAdj: Int32Array = new Int32Array(rawStart[vertexCount]!);
  const cursor: Int32Array = rawStart.slice(0, vertexCount);
  for (let i: number = 0; i < indexCount; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    const ca: number = cursor[a]!;
    rawAdj[ca] = b;
    rawAdj[ca + 1] = c;
    cursor[a] = ca + 2;
    const cb: number = cursor[b]!;
    rawAdj[cb] = c;
    rawAdj[cb + 1] = a;
    cursor[b] = cb + 2;
    const cc: number = cursor[c]!;
    rawAdj[cc] = a;
    rawAdj[cc + 1] = b;
    cursor[c] = cc + 2;
  }

  // Each vertex enters the queue once. Shorten its filled row in place.
  const adjEnd: Int32Array = cursor;
  const seenStamp: Int32Array = new Int32Array(vertexCount).fill(-1);
  const deduplicate = (v: number): number => {
    let writePos: number = rawStart[v]!;
    const rawEnd: number = adjEnd[v]!;
    for (let e: number = writePos; e < rawEnd; ++e) {
      const u: number = rawAdj[e]!;
      if (seenStamp[u] === v) continue;
      seenStamp[u] = v;
      rawAdj[writePos++] = u;
    }
    adjEnd[v] = writePos;
    return writePos;
  };
  const adj: Int32Array = rawAdj;

  // Step C: BFS outward from seam vertices up to each seam's hop budget.
  const queue: Int32Array = new Int32Array(vertexCount);
  let qHead: number = 0;
  let qTail: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    if (dist[v] === 0 && locked[v] === 0) {
      if (hopCap[v]! > maxMajorHops) hopCap[v] = maxMajorHops;
      queue[qTail++] = v;
    }
  }
  while (qHead < qTail) {
    const v: number = queue[qHead++]!;
    const d: number = dist[v]!;
    const cap: number = hopCap[v]!;
    const start: number = rawStart[v]!;
    const end: number = deduplicate(v);
    if (d >= cap) continue;
    const nextD: number = d + 1;
    for (let e: number = start; e < end; ++e) {
      const u: number = adj[e]!;
      if (locked[u] !== 0) continue;
      if (dist[u] === -1) {
        dist[u] = nextD;
        hopCap[u] = cap;
        queue[qTail++] = u;
      }
    }
  }
  const collarCount: number = qTail;
  if (collarCount === 0) return;

  // Only the weights change between passes. Once the collar is known its
  // hop limits can hold the fixed exclusion masks instead. Fractional ramps
  // apply only to the initial distribution, so the collar fades continuously.
  const forbidden = hopCap;
  for (let ci: number = 0; ci < collarCount; ++ci) {
    const v: number = queue[ci]!;
    const owner: number = vertexOwner[v]!;
    const side: number = ownerSide[owner]!;
    const flags: number = ownerFlags[owner]!;
    let mask: number = side < 0 ? 2 : side > 0 ? 1 : 0;
    if (flags & 8) mask |= 32; // A finger cannot follow the forearm.
    if (flags & (1 | 16)) {
      const y: number = positions[3 * v + 1]!;
      const z: number = positions[3 * v + 2]!;
      if (flags & 1) {
        // The trunk keeps the opposite shoulder, arms below the axilla
        // and legs above the pelvis out of the blend.
        if (z > 1e-4) mask |= 1;
        if (z < -1e-4) mask |= 2;
        if (y <= chestHoldY - armBand || Math.abs(z) <= 0.48 * shoulderLat) mask |= 4;
        if (y >= hipsHoldY + 0.012) mask |= 8;
      }
      if (y >= legJointY - 0.95 * hipLat && Math.abs(z) < 1e-4) mask |= 8;
    } else if (flags & 2) {
      const armHoldY: number = side < 0 ? leftArmHoldY : rightArmHoldY;
      if (armHoldY !== -Infinity && positions[3 * v + 1]! <= armHoldY - 0.5 * armBand) mask |= 16;
    }
    forbidden[v] = mask;
  }

  // Step D: Sparse Jacobi passes strictly over `queue[0..collarCount-1]`.
  const nextSlot: Int16Array = new Int16Array(collarCount * MAX_INFLUENCES);
  const nextVal: Float32Array = new Float32Array(collarCount * MAX_INFLUENCES);
  const nextLen: Uint8Array = new Uint8Array(collarCount);
  const accumVal: Float64Array = new Float64Array(slotCount);
  const accumUsed: Int32Array = new Int32Array(slotCount);

  for (let pass: number = 0; pass < passes; ++pass) {
    for (let ci: number = 0; ci < collarCount; ++ci) {
      const v: number = queue[ci]!;
      const start: number = rawStart[v]!;
      const end: number = adjEnd[v]!;
      const deg: number = end - start;
      if (deg === 0) {
        const srcBase: number = v * MAX_INFLUENCES;
        const dstBase: number = ci * MAX_INFLUENCES;
        const len: number = wLen[v]!;
        nextLen[ci] = len;
        for (let k: number = 0; k < len; ++k) {
          nextSlot[dstBase + k] = wSlot[srcBase + k]!;
          nextVal[dstBase + k] = wVal[srcBase + k]!;
        }
        continue;
      }

      let usedCount: number = 0;
      const vBase: number = v * MAX_INFLUENCES;
      const vLen: number = wLen[v]!;
      for (let k: number = 0; k < vLen; ++k) {
        const s: number = wSlot[vBase + k]!;
        if (accumVal[s] === 0) accumUsed[usedCount++] = s;
        accumVal[s] = accumVal[s]! + 0.5 * wVal[vBase + k]!;
      }
      const neighborScale: number = 0.5 / deg;
      for (let e: number = start; e < end; ++e) {
        const u: number = adj[e]!;
        const uBase: number = u * MAX_INFLUENCES;
        const uLen: number = wLen[u]!;
        for (let k: number = 0; k < uLen; ++k) {
          const s: number = wSlot[uBase + k]!;
          if (accumVal[s] === 0) accumUsed[usedCount++] = s;
          accumVal[s] = accumVal[s]! + neighborScale * wVal[uBase + k]!;
        }
      }

      const forbidMask: number = forbidden[v]!;
      const vDigit: number = ownerDigitId[vertexOwner[v]!]!;

      let keptSum: number = 0;
      for (let k: number = 0; k < usedCount; ++k) {
        const s: number = accumUsed[k]!;
        const sf: number = slotFlags[s]!;
        if ((sf & forbidMask) !== 0) {
          accumVal[s] = 0;
          continue;
        }
        // Prevent cross-bleeding between adjacent fingers/toes across palm/foot webs.
        if (vDigit >= 0) {
          const sd: number = slotDigitId[s]!;
          if (sd >= 0 && sd !== vDigit) {
            accumVal[s] = 0;
            continue;
          }
        }
        keptSum += accumVal[s]!;
      }

      const dstBase: number = ci * MAX_INFLUENCES;
      if (keptSum <= 1e-12) {
        nextLen[ci] = vLen;
        for (let k: number = 0; k < vLen; ++k) {
          nextSlot[dstBase + k] = wSlot[vBase + k]!;
          nextVal[dstBase + k] = wVal[vBase + k]!;
        }
      } else {
        nextLen[ci] = writeTopAccumulated(
          accumUsed,
          accumVal,
          usedCount,
          1 / keptSum,
          nextSlot,
          nextVal,
          dstBase,
        );
      }
      for (let k: number = 0; k < usedCount; ++k) accumVal[accumUsed[k]!] = 0;
    }

    // Commit smoothed collar rows back.
    for (let ci: number = 0; ci < collarCount; ++ci) {
      const v: number = queue[ci]!;
      const srcBase: number = ci * MAX_INFLUENCES;
      const dstBase: number = v * MAX_INFLUENCES;
      const len: number = nextLen[ci]!;
      wLen[v] = len;
      for (let k: number = 0; k < len; ++k) {
        wSlot[dstBase + k] = nextSlot[srcBase + k]!;
        wVal[dstBase + k] = nextVal[srcBase + k]!;
      }
    }
  }
}

/** Verify rest-bone sagittal symmetry and build palette slot -> mirrored slot map. */
function buildMirrorSlotMap(
  palette: readonly string[],
  placeOf: ReadonlyMap<string, IAutoMovieVector3>,
  slotOf: ReadonlyMap<string, number>,
  bars: readonly (readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[])[],
): Int16Array | null {
  const slotCount: number = palette.length;
  const mirrorSlot: Int16Array = new Int16Array(slotCount);
  for (let s: number = 0; s < slotCount; ++s) {
    const bone: string = palette[s]!;
    const mName: string | undefined = mirrorBoneName(bone);
    const opposite: string = mName ?? bone;
    const ms: number | undefined = slotOf.get(opposite);
    if (ms === undefined) return null;
    const p: IAutoMovieVector3 | undefined = placeOf.get(bone);
    const q: IAutoMovieVector3 | undefined = placeOf.get(opposite);
    if (p === undefined || q === undefined || !isSagittalMirrorVec(p, q, 0)) return null;
    // Check the segments used for distances, including branches on a
    // central bone. Their order does not affect the minimum.
    const other = bars[ms]!;
    if (bars[s]!.length !== other.length) return null;
    for (const [a, b] of bars[s]!)
      if (!other.some(([c, d]) =>
        isSagittalMirrorVec(a, c, 0) && isSagittalMirrorVec(b, d, 0),
      )) return null;
    mirrorSlot[s] = ms;
  }
  return mirrorSlot;
}

/** Verify whether vertices `v` and `p` lie at sagittal mirror positions. */
function isMirroredPosition(
  positions: ArrayLike<number>,
  v: number,
  p: number,
): boolean {
  const a: number = 3 * v;
  const b: number = 3 * p;
  return (
    positions[a] === positions[b] &&
    positions[a + 1] === positions[b + 1] &&
    positions[a + 2] === -positions[b + 2]!
  );
}

/** Split the initial weight of a midline point between paired bones. */
function balanceMidline(
  mirrorSlot: Int16Array,
  wSlot: Int16Array,
  wVal: Float32Array,
  base: number,
  length: number,
  accum: Float64Array,
  used: Int32Array,
): number {
  let count: number = 0;
  let sum: number = 0;
  for (let k: number = 0; k < length; ++k) {
    const s: number = wSlot[base + k]!;
    const ms: number = mirrorSlot[s]!;
    const w: number = wVal[base + k]!;
    if (accum[s] === 0) used[count++] = s;
    accum[s]! += s === ms ? w : 0.5 * w;
    if (s !== ms) {
      if (accum[ms] === 0) used[count++] = ms;
      accum[ms]! += 0.5 * w;
    }
    sum += w;
  }
  const written: number = sum > 0
    ? writeTopAccumulated(used, accum, count, 1 / sum, wSlot, wVal, base)
    : length;
  for (let k: number = 0; k < count; ++k) accum[used[k]!] = 0;
  return written;
}

/** A nail follows the bone with the largest total weight, first slot on a tie. */
function bindPlate(
  rows: readonly number[],
  totals: Float64Array,
  wSlot: Int16Array,
  wVal: Float32Array,
  wLen: Uint8Array,
): void {
  totals.fill(0);
  for (const v of rows) {
    const base: number = v * MAX_INFLUENCES;
    const len: number = wLen[v]!;
    for (let k: number = 0; k < len; ++k) {
      const s: number = wSlot[base + k]!;
      totals[s]! += wVal[base + k]!;
    }
  }
  let best: number = 0;
  for (let s: number = 1; s < totals.length; ++s)
    if (totals[s]! > totals[best]!) best = s;
  for (const v of rows) wSlot[v * MAX_INFLUENCES] = best;
}

/** Analytic symmetric iliac/pubic/ischial pelvis struts from rest joints (zero ray casts). */
function buildAnalyticPelvisBranches(
  placeOf: ReadonlyMap<string, IAutoMovieVector3>,
): (readonly [IAutoMovieVector3, IAutoMovieVector3])[] {
  const hips: IAutoMovieVector3 | undefined = placeOf.get("hips");
  const spine: IAutoMovieVector3 | undefined = placeOf.get("spine");
  const leftLeg: IAutoMovieVector3 | undefined = placeOf.get("leftUpperLeg");
  const rightLeg: IAutoMovieVector3 | undefined = placeOf.get("rightUpperLeg");
  if (!hips || !spine || !leftLeg || !rightLeg) return [];
  const rise: number = Math.max(0.04, spine.y - hips.y);
  const struts: (readonly [IAutoMovieVector3, IAutoMovieVector3])[] = [];
  for (const leg of [leftLeg, rightLeg]) {
    const lat: number = leg.z - hips.z;
    const halfLat: number = Math.abs(lat);
    if (halfLat <= 1e-4) continue;
    // Iliac crest wing strut (anterior-lateral-superior, strictly in the upper pelvic basin
    // above the femoral head so hips holds the waist/iliac crest without pulling the thigh)
    struts.push([
      hips,
      {
        x: hips.x + 0.22 * halfLat,
        y: hips.y + 0.55 * rise,
        z: hips.z + 0.65 * lat,
      },
    ]);
    // Posterior iliac / sacral strut (above gluteal fold)
    struts.push([
      hips,
      {
        x: hips.x - 0.32 * halfLat,
        y: hips.y + 0.42 * rise,
        z: hips.z + 0.55 * lat,
      },
    ]);
  }
  return struts;
}

/** Restrict each region to the chain that can move it. */
function mapOwnerToBones(
  owner: string,
  palette: readonly string[],
  slotOf: ReadonlyMap<string, number>,
  given: ReadonlyMap<string, string>,
  helperSet: ReadonlySet<string>,
  barCounts: Int32Array,
): {
  readonly slots: Int32Array;
  readonly group: string;
  readonly side: -1 | 0 | 1;
  readonly flags: number;
  readonly digitId: number;
} {
  const pick = (names: readonly string[]): Int32Array => {
    const out: number[] = [];
    for (const name of names) {
      const target: string = given.get(name) ?? name;
      const s: number | undefined = slotOf.get(target);
      if (s !== undefined && !helperSet.has(target) && barCounts[s]! > 0 && !out.includes(s)) {
        out.push(s);
      }
    }
    return new Int32Array(out);
  };

  const info = classifyOwner(owner);
  if (info === null) return { slots: new Int32Array(0), group: owner, side: 0, flags: 0, digitId: -1 };
  switch (info.kind) {
    case "trunk":
      return {
        slots: pick([
          "hips",
          "spine",
          "chest",
          "upperChest",
          "neck",
          "head",
          "leftShoulder",
          "rightShoulder",
          "leftUpperArm",
          "rightUpperArm",
          "leftUpperLeg",
          "rightUpperLeg",
        ]),
        group: "trunk",
        side: 0,
        flags: 1,
        digitId: -1,
      };
    case "headMass":
      return { slots: pick(["head", "neck", "chest"]), group: "head", side: 0, flags: 4, digitId: -1 };
    case "headFeature":
      return { slots: pick(["head"]), group: "head", side: 0, flags: 0, digitId: -1 };
    case "arm": {
      const side = info.side;
      return {
        slots: pick([
          "chest",
          "upperChest",
          `${side}Shoulder`,
          `${side}UpperArm`,
          `${side}LowerArm`,
          `${side}Hand`,
        ]),
        group: `arm.${side}`,
        side: side === "left" ? -1 : 1,
        flags: 2,
        digitId: -1,
      };
    }
    case "finger": {
      const { side, digit } = info;
      const chain: string[] =
        digit === "thumb"
          ? [`${side}Hand`, `${side}ThumbMetacarpal`, `${side}ThumbProximal`, `${side}ThumbDistal`]
          : (() => {
              const cap: string = FINGER_BONE_PREFIX[digit] ?? "Index";
              return [
                `${side}Hand`,
                `${side}${cap}Proximal`,
                `${side}${cap}Intermediate`,
                `${side}${cap}Distal`,
              ];
            })();
      return {
        slots: pick(chain),
        group: `finger.${side}.${digit}`,
        side: side === "left" ? -1 : 1,
        flags: 8,
        digitId: FINGER_DIGIT_ID[digit] ?? 1,
      };
    }
    case "leg": {
      const side = info.side;
      return {
        slots: pick(["hips", `${side}UpperLeg`, `${side}LowerLeg`, `${side}Foot`]),
        group: `leg.${side}`,
        side: side === "left" ? -1 : 1,
        flags: 16,
        digitId: -1,
      };
    }
    case "foot": {
      const side = info.side;
      const footBones: string[] = [`${side}LowerLeg`, `${side}Foot`];
      for (const key of TOE_BONE_KEYS) {
        const pName: string = `${side}${key}Proximal`;
        if (slotOf.has(pName)) footBones.push(pName);
      }
      if (footBones.length === 2) footBones.push(`${side}Toes`);
      return {
        slots: pick(footBones),
        group: `foot.${side}`,
        side: side === "left" ? -1 : 1,
        flags: 0,
        digitId: -1,
      };
    }
    case "toe": {
      const { side, num } = info;
      const key: string = TOE_BONE_KEYS[num - 1] ?? "Hallux";
      const pivotName: string = `${side}${key}Proximal`;
      const toeBone: string = slotOf.has(pivotName)
        ? pivotName
        : (palette.find((b) => b.startsWith(`${side}${key}`)) ?? `${side}Toes`);
      return {
        slots: pick([`${side}Foot`, toeBone]),
        group: `toe.${side}.${num}`,
        side: side === "left" ? -1 : 1,
        flags: 8,
        digitId: 4 + Math.max(1, Math.min(5, num)),
      };
    }
  }
}

/** Estimated decay lengths in units of local skin depth, by anatomical region. */
function boneDecayAlpha(bone: string): number {
  if (
    bone.includes("Thumb") ||
    bone.includes("Index") ||
    bone.includes("Middle") ||
    bone.includes("Ring") ||
    bone.includes("Little") ||
    bone.includes("Hallux") ||
    bone.includes("Toe2") ||
    bone.includes("Toe3") ||
    bone.includes("Toe4") ||
    bone.includes("Toe5") ||
    bone.endsWith("Toes")
  ) {
    return 0.60;
  }
  if (bone.endsWith("Hand") || bone.endsWith("Foot")) return 0.62;
  if (bone.endsWith("LowerArm") || bone.endsWith("UpperArm")) return 0.68;
  if (bone.endsWith("LowerLeg") || bone.endsWith("UpperLeg")) return 0.68;
  if (bone.endsWith("Shoulder")) return 0.45;
  if (bone === "neck" || bone === "head") return 0.48;
  if (bone === "hips" || bone === "spine" || bone === "chest" || bone === "upperChest") {
    return 0.42;
  }
  return 0.55;
}

/** Squared Euclidean distance from point (px,py,pz) to the nearest of `count` segments in `coords`. */
function pointToBarsDist2(
  px: number,
  py: number,
  pz: number,
  coords: Float64Array,
  count: number,
): number {
  let best: number = Infinity;
  for (let i: number = 0; i < count; ++i) {
    const o: number = i * 6;
    const ax: number = coords[o]!;
    const ay: number = coords[o + 1]!;
    const az: number = coords[o + 2]!;
    const abx: number = coords[o + 3]! - ax;
    const aby: number = coords[o + 4]! - ay;
    const abz: number = coords[o + 5]! - az;
    const apx: number = px - ax;
    const apy: number = py - ay;
    const apz: number = pz - az;
    const len2: number = abx * abx + aby * aby + abz * abz;
    let dx: number;
    let dy: number;
    let dz: number;
    if (len2 <= 1e-18) {
      dx = apx;
      dy = apy;
      dz = apz;
    } else {
      let t: number = (apx * abx + apy * aby + apz * abz) / len2;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      dx = apx - t * abx;
      dy = apy - t * aby;
      dz = apz - t * abz;
    }
    const d2: number = dx * dx + dy * dy + dz * dz;
    if (d2 < best) best = d2;
  }
  return best;
}

/** Write up to `MAX_INFLUENCES` normalized weights from sparse accumulator arrays. */
function writeTopAccumulated(
  used: Int32Array,
  accum: Float64Array,
  count: number,
  invSum: number,
  outSlot: Int16Array,
  outVal: Float32Array,
  base: number,
): number {
  if (count <= MAX_INFLUENCES) {
    let written: number = 0;
    let keptSum: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const slot: number = used[i]!;
      const w: number = accum[slot]! * invSum;
      if (w < RESOLUTION) continue;
      outSlot[base + written] = slot;
      outVal[base + written] = w;
      keptSum += w;
      ++written;
    }
    if (written === 0) {
      outSlot[base] = used[0]!;
      outVal[base] = 1;
      return 1;
    }
    if (keptSum > 0 && Math.abs(keptSum - 1) > 1e-6) {
      const s: number = 1 / keptSum;
      for (let k: number = 0; k < written; ++k) outVal[base + k] = outVal[base + k]! * s;
    }
    return written;
  }
  let written: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const slot: number = used[i]!;
    const w: number = accum[slot]! * invSum;
    if (w < RESOLUTION) continue;
    if (written < MAX_INFLUENCES) {
      let pos: number = written++;
      while (pos > 0 && outVal[base + pos - 1]! < w) {
        outVal[base + pos] = outVal[base + pos - 1]!;
        outSlot[base + pos] = outSlot[base + pos - 1]!;
        --pos;
      }
      outVal[base + pos] = w;
      outSlot[base + pos] = slot;
    } else if (w > outVal[base + MAX_INFLUENCES - 1]!) {
      let pos: number = MAX_INFLUENCES - 1;
      while (pos > 0 && outVal[base + pos - 1]! < w) {
        outVal[base + pos] = outVal[base + pos - 1]!;
        outSlot[base + pos] = outSlot[base + pos - 1]!;
        --pos;
      }
      outVal[base + pos] = w;
      outSlot[base + pos] = slot;
    }
  }
  if (written === 0) {
    outSlot[base] = used[0]!;
    outVal[base] = 1;
    return 1;
  }
  let keptSum: number = 0;
  for (let k: number = 0; k < written; ++k) keptSum += outVal[base + k]!;
  if (keptSum > 0) {
    const s: number = 1 / keptSum;
    for (let k: number = 0; k < written; ++k) outVal[base + k] = outVal[base + k]! * s;
  }
  return written;
}

function edgeLen(positions: ArrayLike<number>, a: number, b: number): number {
  const i: number = 3 * a;
  const j: number = 3 * b;
  const dx: number = positions[i]! - positions[j]!;
  const dy: number = positions[i + 1]! - positions[j + 1]!;
  const dz: number = positions[i + 2]! - positions[j + 2]!;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** C1 Hermite ramp from 0 at `edge0` to 1 at `edge1` (supports decreasing intervals). */
function smoothRamp(edge0: number, edge1: number, x: number): number {
  const span: number = edge1 - edge0;
  if (span === 0) return x >= edge1 ? 1 : 0;
  const t: number = clamp((x - edge0) / span, 0, 1);
  return t * t * (3 - 2 * t);
}

interface IPlaneBound {
  readonly ox: number;
  readonly oy: number;
  readonly oz: number;
  readonly dx: number;
  readonly dy: number;
  readonly dz: number;
}

function buildDistalPlane(
  from: IAutoMovieVector3 | undefined,
  at: IAutoMovieVector3 | undefined,
): IPlaneBound | null {
  if (!from || !at) return null;
  const dx: number = at.x - from.x;
  const dy: number = at.y - from.y;
  const dz: number = at.z - from.z;
  const len: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (len <= 1e-6) return null;
  const inv: number = 1 / len;
  return { ox: at.x, oy: at.y, oz: at.z, dx: dx * inv, dy: dy * inv, dz: dz * inv };
}

function boneDigitId(bone: string): number {
  if (bone.includes("Thumb")) return 0;
  if (bone.includes("Index")) return 1;
  if (bone.includes("Middle")) return 2;
  if (bone.includes("Ring")) return 3;
  if (bone.includes("Little")) return 4;
  if (bone.includes("Hallux")) return 5;
  if (bone.includes("Toe2")) return 6;
  if (bone.includes("Toe3")) return 7;
  if (bone.includes("Toe4")) return 8;
  if (bone.includes("Toe5")) return 9;
  return -1;
}

const FINGER_DIGIT_ID: Readonly<Record<string, number>> = {
  thumb: 0,
  index: 1,
  middle: 2,
  ring: 3,
  pinky: 4,
};

const FINGER_BONE_PREFIX: Readonly<Record<string, string>> = {
  index: "Index",
  middle: "Middle",
  ring: "Ring",
  pinky: "Little",
};

const TOE_BONE_KEYS: readonly string[] = [
  "Hallux",
  "Toe2",
  "Toe3",
  "Toe4",
  "Toe5",
];
