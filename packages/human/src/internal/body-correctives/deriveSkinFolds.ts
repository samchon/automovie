import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../humanoid-rom/DEFAULT_JOINT_AXES";
import type { IHumanAngleRange } from "../humanoid-rom/IHumanAngleRange";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanRestAngles } from "../humanoid-rom/IHumanRestAngles";
import type { IHumanBone } from "../skin-rig/IHumanBone";
import { isSagittalMirrorVec } from "./isSagittalMirrorVec";
import { mirrorBoneName } from "./mirrorBoneName";

/**
 * Place the folds of a skin, one at each side to which a joint bends far enough to press
 * the skin together.
 *
 * A joint swings its bone about its two axes across the bone, each way as far as its range
 * goes from the rest pose. Where that is beyond the onset, a fold lies to that side as far
 * from the joint as the joint lies deep there, and reaches as far around that place. The
 * passes grow with the square of the number of edges in that reach, because a pass spreads
 * by the square of an edge.
 *
 * The backs of the knees, the armpits, the groins and the knuckles of a person follow from
 * this one law, and so do the hocks of a horse. No joint is known by its name.
 *
 * @param skin The skin, facing outward, metres.
 * @param rest The resolved bones of the rest pose.
 * @param bones The bones with their parents and ranges.
 * @param given Bones whose skin moves by a law of its own. They make no fold.
 * @returns The folds and the vertices inside them. A joint that meets no skin to a side
 *   has no fold there.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the plateau, the range of bend over
 *   which a fold sets in, and the passes on a mesh of its size, which `SPREAD` states free of that
 *   size. It lists the folds of one body by hand
 */
export function deriveSkinFolds(
  skin: { readonly positions: ArrayLike<number>; readonly indices: ArrayLike<number> },
  rest: readonly IAutoMovieResolvedBone[],
  bones: readonly Pick<IHumanBone, "bone" | "parent" | "constraint">[],
  joints: {
    readonly axes: Readonly<Partial<Record<string, IHumanJointAxes>>>;
    readonly rests: Readonly<Partial<Record<string, IHumanRestAngles>>>;
  },
  given: { has(bone: string): boolean },
  partners?: Int32Array,
): IAutoMovieMeshSkinCorrectives {
  const resolved: ReadonlyMap<string, IAutoMovieResolvedBone> = new Map(
    rest.map((one): [string, IAutoMovieResolvedBone] => [one.bone, one]),
  );
  // Each child contributes once, in declared order. Calculate the turns
  // before indexing a mesh that may have no active folds.
  const children = new Map<string, string[]>();
  for (const { bone, parent } of bones) {
    if (parent === null || given.has(bone)) continue;
    let group = children.get(parent);
    if (!group) children.set(parent, group = []);
    group.push(bone);
  }
  const jointTurns: {
    readonly bone: string;
    readonly parent: string;
    readonly joint: IAutoMovieVector3;
    readonly along: IAutoMovieVector3;
    readonly angledJunction: boolean;
    readonly flexion: readonly IAutoMovieVector3[];
    readonly abduction: readonly IAutoMovieVector3[];
  }[] = [];
  for (const { bone, parent, constraint } of bones) {
    if (parent === null || constraint === null || given.has(bone)) continue;
    const { worldPosition: joint, worldRotation }: IAutoMovieResolvedBone =
      resolved.get(bone)!;
    const above: IAutoMovieResolvedBone = resolved.get(parent)!;
    const axes: IHumanJointAxes = joints.axes[bone] ?? DEFAULT_JOINT_AXES;
    // The line of the bone is its twist axis, on the side away from its parent.
    const line: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      worldRotation,
      AutoMovieGeometryVector3.normalize(axes.twist),
    );
    const away: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(joint, above.worldPosition);
    const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      line,
      AutoMovieGeometryVector3.dot(line, onward(bone) ?? away) < 0 ? -1 : 1,
    );
    const awayLength: number = AutoMovieGeometryVector3.length(away);
    // An angled two-axis junction (such as a limb leaving a trunk or girdle)
    // compresses skin diagonally across the concave web beside the joint, where
    // the ray `joint + toward * depth` shoots into the trunk interior instead of
    // landing on the skin point that stopped the empty ball.
    const angledJunction: boolean =
      awayLength > 0 && AutoMovieGeometryVector3.dot(away, along) / awayLength < JUNCTION_ALIGN;
    const axisDirections: Record<"flexion" | "abduction", IAutoMovieVector3[]> = {
      flexion: [],
      abduction: [],
    };
    for (const name of ["flexion", "abduction"] as const) {
      const range: IHumanAngleRange | null = constraint[name];
      if (range === null) continue;
      const { sign = 1, neutral = 0 } = joints.rests[bone]?.[name] ?? {};
      const about: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        worldRotation,
        AutoMovieGeometryVector3.normalize(axes[name]),
      );
      for (const end of [range.min, range.max]) {
        const turn: number = (sign * (end - neutral) * Math.PI) / 180;
        if (Math.abs(turn) <= ONSET) continue;
        const toward: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
          AutoMovieGeometryVector3.cross(about, along),
          Math.sign(turn),
        );
        if (AutoMovieGeometryVector3.length(toward) <= 0) continue;
        axisDirections[name].push(AutoMovieGeometryVector3.normalize(toward));
      }
    }
    if (axisDirections.flexion.length > 0 || axisDirections.abduction.length > 0)
      jointTurns.push({
        bone,
        parent,
        joint,
        along,
        angledJunction,
        flexion: axisDirections.flexion,
        abduction: axisDirections.abduction,
      });
  }
  if (jointTurns.length === 0) return { moved: new Uint32Array(0), folds: [] };

  const { positions, indices } = skin;
  const vertexCount: number = positions.length / 3;

  // Snapshot flat coordinates once and build an O(V) Y-bucket spatial index
  // for exact candidate pruning in `press` and certified outward pruning in `depthOf`.
  const posX: Float64Array = new Float64Array(vertexCount);
  const posY: Float64Array = new Float64Array(vertexCount);
  const posZ: Float64Array = new Float64Array(vertexCount);
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  for (let v: number = 0; v < vertexCount; ++v) {
    const o: number = 3 * v;
    const y: number = positions[o + 1]!;
    posX[v] = positions[o]!;
    posY[v] = y;
    posZ[v] = positions[o + 2]!;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const bucketCount: number = Math.max(1, Math.min(512, vertexCount >> 4));
  const spanY: number = maxY > minY ? maxY - minY : 1;
  const invBinH: number = bucketCount / spanY;
  const binStart: Int32Array = new Int32Array(bucketCount + 1);
  for (let v: number = 0; v < vertexCount; ++v) {
    let b: number = ((posY[v]! - minY) * invBinH) | 0;
    if (b < 0) b = 0;
    else if (b >= bucketCount) b = bucketCount - 1;
    ++binStart[b + 1]!;
  }
  for (let b: number = 0; b < bucketCount; ++b) binStart[b + 1]! += binStart[b]!;
  const binCursor: Int32Array = binStart.slice(0, bucketCount);
  const binVerts: Int32Array = new Int32Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    let b: number = ((posY[v]! - minY) * invBinH) | 0;
    if (b < 0) b = 0;
    else if (b >= bucketCount) b = bucketCount - 1;
    binVerts[binCursor[b]!++] = v;
  }

  interface IPendingFold {
    readonly center: IAutoMovieVector3;
    readonly depth: number;
    readonly inside: number[];
    readonly swings: IAutoMovieMeshSkinCorrectives.IFold["swings"];
  }
  // Validate the whole reflection map once, at the first pair of turns
  // that could share an answer. A single active side never needs it.
  let paired: boolean | undefined;

  /**
   * Check the whole skin, since a nearer point on the other side can
   * change the tangent even if every point in the first fold is paired.
   * The partner map comes from topology and can survive a shape edit.
   * A reciprocal map covering every vertex proves both directions.
   */
  function hasMirroredPositions(pairs: Int32Array): boolean {
    if (pairs.length !== vertexCount) return false;
    for (let v: number = 0; v < vertexCount; ++v) {
      const p: number = pairs[v]!;
      if (pairs[p] !== v) return false;
      if (p < v) continue;
      if (posX[v] !== posX[p] || posY[v] !== posY[p] || posZ[v] !== -posZ[p]!)
        return false;
    }
    return true;
  }

  const solvedByBone: Map<string, {
    readonly entry: (typeof jointTurns)[number];
    readonly records: readonly {
      readonly toward: IAutoMovieVector3;
      readonly center: IAutoMovieVector3;
      readonly depth: number;
      readonly inside: readonly number[];
    }[];
  }> = new Map();
  const pendingFolds: IPendingFold[] = [];
  const moved: Uint8Array = new Uint8Array(vertexCount);
  for (const entry of jointTurns) {
    // When `partners` is available and the opposite side was already solved with
    // exact sagittal mirror joint geometry, mirror its fold centers/inside sets directly.
    const mirrorName: string | undefined =
      partners !== undefined && paired !== false ? mirrorBoneName(entry.bone) : undefined;
    const prior = mirrorName === undefined ? undefined : solvedByBone.get(mirrorName);
    if (
      prior !== undefined &&
      partners !== undefined &&
      prior.entry.angledJunction === entry.angledJunction &&
      prior.entry.flexion.length === entry.flexion.length &&
      prior.entry.abduction.length === entry.abduction.length &&
      // Fold membership has strict boundaries. Even a joint shift smaller
      // than the normal tolerance can move a vertex outside the fold.
      isSagittalMirrorVec(prior.entry.joint, entry.joint, 0) &&
      isSagittalMirrorVec(prior.entry.along, entry.along, 0) &&
      prior.entry.flexion.every((v, i) => isSagittalMirrorVec(v, entry.flexion[i]!, 0)) &&
      prior.entry.abduction.every((v, i) => isSagittalMirrorVec(v, entry.abduction[i]!, 0)) &&
      (paired ??= hasMirroredPositions(partners))
    ) {
      const bent: IAutoMovieResolvedBone = resolved.get(entry.bone)!;
      const parentRotInv = AutoMovieGeometryQuaternion.inverse(resolved.get(entry.parent)!.worldRotation);
      const bentRotInv = AutoMovieGeometryQuaternion.inverse(bent.worldRotation);
      for (const rec of prior.records) {
        const inside: number[] = [];
        for (const v of rec.inside) {
          const p: number = partners[v]!;
          inside.push(p);
          moved[p] = 1;
        }
        const mToward: IAutoMovieVector3 = {
          x: rec.toward.x,
          y: rec.toward.y,
          z: -rec.toward.z,
        };
        pendingFolds.push({
          center: { x: rec.center.x, y: rec.center.y, z: -rec.center.z },
          depth: rec.depth,
          inside,
          swings: [
            {
              bone: entry.bone,
              parent: entry.parent,
              axis: AutoMovieGeometryQuaternion.rotateVector(bentRotInv, entry.along),
              toward: AutoMovieGeometryQuaternion.rotateVector(parentRotInv, mToward),
            },
          ],
        });
      }
      continue;
    }

    const cardinals: readonly IAutoMovieVector3[] = [
      ...entry.flexion,
      ...entry.abduction,
    ];
    const hits = cardinals.map((toward) => ({
      toward,
      hit: depthOf(entry.joint, toward),
    }));
    // A concave limb-trunk junction (shoulder, hip) has an angled parent-to-child
    // turn, two active bend axes, and at least one cardinal empty ball that meets
    // the skin off-axis beside the joint rather than straight along `toward`.
    const concaveJunction: boolean =
      entry.angledJunction &&
      entry.flexion.length > 0 &&
      entry.abduction.length > 0 &&
      hits.some(({ hit }) => hit.depth < Infinity && hit.alignment < TANGENT_ALIGN);
    const startIdx: number = pendingFolds.length;
    const towardList: IAutoMovieVector3[] = [];
    for (const { toward, hit } of hits) {
      const before: number = pendingFolds.length;
      press(entry.bone, entry.parent, entry.joint, entry.along, toward, hit, concaveJunction);
      if (pendingFolds.length > before) towardList.push(toward);
    }
    if (concaveJunction) {
      for (const flex of entry.flexion)
        for (const abd of entry.abduction) {
          const diagonal: IAutoMovieVector3 = AutoMovieGeometryVector3.add(flex, abd);
          if (AutoMovieGeometryVector3.length(diagonal) <= 0) continue;
          const unit: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(diagonal);
          const before: number = pendingFolds.length;
          press(
            entry.bone,
            entry.parent,
            entry.joint,
            entry.along,
            unit,
            depthOf(entry.joint, unit),
            true,
          );
          if (pendingFolds.length > before) towardList.push(unit);
        }
    }
    if (mirrorName !== undefined && paired !== false) {
      const records = [];
      for (let idx: number = startIdx; idx < pendingFolds.length; ++idx) {
        const pf: IPendingFold = pendingFolds[idx]!;
        records.push({
          toward: towardList[idx - startIdx]!,
          center: pf.center,
          depth: pf.depth,
          inside: pf.inside,
        });
      }
      solvedByBone.set(entry.bone, { entry, records });
    }
  }

  // A joint may bend towards empty space. Nothing then needs edge
  // lengths, the two per-vertex accumulators or a scan of moved rows.
  if (pendingFolds.length === 0) return { moved: new Uint32Array(0), folds: [] };
  const cornerCount: number = indices.length;
  // Compute outgoing edge length sum & count ONLY for vertices inside at least one fold,
  // in one single linear pass over `indices` (eliminating 3F CSR & binary heap allocations).
  const vertEdgeSum: Float64Array = new Float64Array(vertexCount);
  const vertEdgeCount: Uint32Array = new Uint32Array(vertexCount);
  for (let i: number = 0; i < cornerCount; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    if (moved[a] === 1) {
      const dx: number = posX[a]! - posX[b]!;
      const dy: number = posY[a]! - posY[b]!;
      const dz: number = posZ[a]! - posZ[b]!;
      vertEdgeSum[a] = vertEdgeSum[a]! + Math.sqrt(dx * dx + dy * dy + dz * dz);
      ++vertEdgeCount[a]!;
    }
    if (moved[b] === 1) {
      const dx: number = posX[b]! - posX[c]!;
      const dy: number = posY[b]! - posY[c]!;
      const dz: number = posZ[b]! - posZ[c]!;
      vertEdgeSum[b] = vertEdgeSum[b]! + Math.sqrt(dx * dx + dy * dy + dz * dz);
      ++vertEdgeCount[b]!;
    }
    if (moved[c] === 1) {
      const dx: number = posX[c]! - posX[a]!;
      const dy: number = posY[c]! - posY[a]!;
      const dz: number = posZ[c]! - posZ[a]!;
      vertEdgeSum[c] = vertEdgeSum[c]! + Math.sqrt(dx * dx + dy * dy + dz * dz);
      ++vertEdgeCount[c]!;
    }
  }

  const folds: IAutoMovieMeshSkinCorrectives.IFold[] = pendingFolds.map(
    ({ center, depth, inside, swings }): IAutoMovieMeshSkinCorrectives.IFold => {
      let sum: number = 0;
      let count: number = 0;
      for (let i: number = 0; i < inside.length; ++i) {
        const v: number = inside[i]!;
        sum += vertEdgeSum[v]!;
        count += vertEdgeCount[v]!;
      }
      const meanEdge: number = count === 0 || sum === 0 ? Infinity : sum / count;
      const ratio: number = depth / meanEdge;
      return {
        center,
        radius: { x: depth, y: depth, z: depth },
        plateau: PLATEAU,
        share: SHARE,
        passes: Math.max(1, Math.round(SPREAD * (ratio * ratio))),
        swings,
        from: ONSET,
        to: WHOLE,
      };
    },
  );
  let movedCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (moved[v] === 1) ++movedCount;
  const movedIndices: Uint32Array = new Uint32Array(movedCount);
  let movedAt: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (moved[v] === 1) movedIndices[movedAt++] = v;
  return {
    moved: movedIndices,
    folds,
  };

  /** The way from a joint to the middle of the joints that ride it. */
  function onward(bone: string): IAutoMovieVector3 | null {
    const riders = children.get(bone)?.map((child) => resolved.get(child)!.worldPosition);
    return !riders
      ? null
      : AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.mean(riders), resolved.get(bone)!.worldPosition);
  }

  /** Lay the fold where a bend to one side presses the skin. */
  function press(
    bone: string,
    parent: string,
    joint: IAutoMovieVector3,
    along: IAutoMovieVector3,
    toward: IAutoMovieVector3,
    hit: {
      readonly depth: number;
      readonly tangent: IAutoMovieVector3 | null;
      readonly alignment: number;
    },
    useTangent: boolean,
  ): void {
    const depth: number = hit.depth;
    if (depth <= 0 || depth === Infinity || hit.tangent === null) return;
    const center: IAutoMovieVector3 = useTangent
      ? hit.tangent
      : AutoMovieGeometryVector3.addScaled(joint, toward, depth);
    const inside: number[] = [];
    const margin: number = depth * (1 + 1e-12);
    let bLo: number = ((center.y - margin - minY) * invBinH) | 0;
    let bHi: number = ((center.y + margin - minY) * invBinH) | 0;
    if (bLo < 0) bLo = 0;
    if (bHi >= bucketCount) bHi = bucketCount - 1;
    const cx: number = center.x;
    const cy: number = center.y;
    const cz: number = center.z;
    for (let b: number = bLo; b <= bHi; ++b) {
      const start: number = binStart[b]!;
      const end: number = binStart[b + 1]!;
      for (let k: number = start; k < end; ++k) {
        const v: number = binVerts[k]!;
        if (
          Math.abs(posX[v]! - cx) < depth &&
          Math.abs(posY[v]! - cy) < depth &&
          Math.abs(posZ[v]! - cz) < depth
        )
          inside.push(v);
      }
    }
    if (inside.length === 0) return;
    for (let i: number = 0; i < inside.length; ++i) moved[inside[i]!] = 1;
    const bent: IAutoMovieResolvedBone = resolved.get(bone)!;
    pendingFolds.push({
      center,
      depth,
      inside,
      swings: [
        {
          bone,
          parent,
          axis: AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(bent.worldRotation), along),
          toward: AutoMovieGeometryQuaternion.rotateVector(
            AutoMovieGeometryQuaternion.inverse(resolved.get(parent)!.worldRotation),
            toward,
          ),
        },
      ],
    });
  }

  /**
   * How deep a joint lies under the skin to one side: the breadth of the largest ball that
   * starts at the joint, lies to that side and holds no skin. In a round limb that is the
   * straight way to the skin. Where a limb leaves a trunk or a neck, the straight way runs on
   * through these, and the ball ends at the skin beside the joint.
   */
  function depthOf(
    joint: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): {
    readonly depth: number;
    readonly tangent: IAutoMovieVector3 | null;
    readonly alignment: number;
  } {
    if (vertexCount === 0) return { depth: Infinity, tangent: null, alignment: 1 };
    const jx: number = joint.x;
    const jy: number = joint.y;
    const jz: number = joint.z;
    const tx: number = toward.x;
    const ty: number = toward.y;
    const tz: number = toward.z;
    let least: number = Infinity;
    let tieX: number = 0;
    let tieY: number = 0;
    let tieZ: number = 0;
    let tieCount: number = 0;
    const tBound: number = AutoMovieGeometryMath.hypot(tx, ty, tz) * (1 + 1e-12);
    const binH: number = spanY / bucketCount;
    let centerBin: number = ((jy - minY) * invBinH) | 0;
    if (centerBin < 0) centerBin = 0;
    else if (centerBin >= bucketCount) centerBin = bucketCount - 1;

    const scanBin = (b: number): void => {
      const start: number = binStart[b]!;
      const end: number = binStart[b + 1]!;
      for (let k: number = start; k < end; ++k) {
        const v: number = binVerts[k]!;
        const wx: number = posX[v]! - jx;
        const wy: number = posY[v]! - jy;
        const wz: number = posZ[v]! - jz;
        const ahead: number = wx * tx + wy * ty + wz * tz;
        if (ahead > 0) {
          const candidate: number = (wx * wx + wy * wy + wz * wz) / ahead;
          if (candidate < least * (1 - 1e-6)) {
            least = candidate;
            tieX = posX[v]!;
            tieY = posY[v]!;
            tieZ = posZ[v]!;
            tieCount = 1;
          } else if (candidate <= least * (1 + 1e-6)) {
            if (candidate < least) least = candidate;
            tieX += posX[v]!;
            tieY += posY[v]!;
            tieZ += posZ[v]!;
            ++tieCount;
          }
        }
      }
    };

    scanBin(centerBin);
    let up: number = centerBin + 1;
    let down: number = centerBin - 1;
    while (up < bucketCount || down >= 0) {
      const dyUp: number =
        up < bucketCount ? Math.max(0, minY + up * binH - jy) : Infinity;
      const dyDown: number =
        down >= 0 ? Math.max(0, jy - (minY + (down + 1) * binH)) : Infinity;
      const nextDy: number = dyUp <= dyDown ? dyUp : dyDown;
      if (nextDy > least * tBound * (1 + 1e-6)) break;
      if (dyUp <= dyDown) scanBin(up++);
      else scanBin(down--);
    }
    if (tieCount === 0 || least === Infinity)
      return { depth: Infinity, tangent: null, alignment: 1 };
    const tangent: IAutoMovieVector3 = {
      x: tieX / tieCount,
      y: tieY / tieCount,
      z: tieZ / tieCount,
    };
    const dx: number = tangent.x - jx;
    const dy: number = tangent.y - jy;
    const dz: number = tangent.z - jz;
    const dist: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
    const alignment: number =
      dist > 0 ? (dx * tx + dy * ty + dz * tz) / dist : 1;
    return { depth: least, tangent, alignment };
  }
}

/** Turn from rest at which the skin starts to press together, radians. */
const ONSET: number = 0.3;

/** Turn from rest at which it is pressed whole, radians. */
const WHOLE: number = 0.91;

/** Part of a fold's reach that takes its whole share. */
const PLATEAU: number = 0.38;

/** Share of the way to the neighbours' mean at the middle of a fold. */
const SHARE: number = 0.5;

/**
 * Passes over the square of the edges in a fold's reach. The source's 18 passes, on edges
 * of about one centimetre over its folds of about eight and a half.
 */
const SPREAD: number = 0.25;

/**
 * Alignment threshold below which a parent-to-child segment bends into an angled
 * junction (such as a shoulder or hip leaving a trunk), ~18 degrees.
 */
const JUNCTION_ALIGN: number = 0.95;

/**
 * Cosine threshold below which the empty ball's tangent skin vertex lies off-axis
 * beside a concave limb-trunk junction rather than dead ahead along `toward`, ~28 degrees.
 */
const TANGENT_ALIGN: number = 0.88;
