import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySkinning,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigPoseOperations as RigPose,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { prepareHumanTargetShape } from "../skin-rig/prepareHumanTargetShape";
import { reflectHumanShape } from "../skin-rig/reflectHumanShape";
import { listSwingVertices } from "./listSwingVertices";
import { MIRROR_TOLERANCE } from "./MIRROR_TOLERANCE";
import { isMirroredSkinWeights } from "./isMirroredSkinWeights";
import { isSagittalMirrorQuat } from "./isSagittalMirrorQuat";
import { isSagittalMirrorVec } from "./isSagittalMirrorVec";
import { mirrorBoneName } from "./mirrorBoneName";
import { prepareBodyTargetPoser } from "./prepareBodyTargetPoser";
import { rampSkinSamples } from "./rampSkinSamples";
import { restoreSkinShift } from "./restoreSkinShift";

/**
 * Shape the skin over the swings of the balls of a rig.
 *
 * A ball swings so far that the blend of its bones carries the skin beside it out along an arc,
 * such as the flank under a raised arm. `AutoMovieGeometrySkinning.prepareSkinHold` says how far
 * it has to come back. That is asked here once for each quarter of the space of a ball, at `STEPS`
 * angles from rest to the end, and stored as shapes whose weights rise and fall with the angle.
 * A pose therefore calculates nothing: it reads the angle.
 *
 * The crease beside a ball is evened out at the same angles as wide as its fold lies deep. The
 * folds of a drawn pose take fewer passes than that, and each shape adds what they leave.
 *
 * Joints that turn by axes have no shapes here. Their skin leaves its bones by less, and the
 * shapes of two axes of one hip together creased the groin of the drawn figure more than the
 * blend alone does. Where a bent one opens, `prepareOpeningTargets` shapes it.
 *
 * @param mesh The skinned rest mesh with its normals.
 * @param rig The rig that the skin follows.
 * @param lines The straight pieces of bone that the joints carry.
 * @param accuracy The greatest error of a point that is allowed, metres.
 * @param reader The target reader of this rest surface.
 * @returns The shapes, none for a side to which no point leaves its bones by more than `SEEN`.
 */
export function prepareSwingTargets(
  mesh: IAutoMovieMesh,
  rig: IAutoMovieSkinRig,
  lines: readonly AutoMovieGeometrySkinning.ISkinBone[],
  accuracy: number,
  reader?: ReturnType<typeof prepareHumanTargetShape>,
  prepared?: ReturnType<typeof prepareBodyTargetPoser>,
  partners?: Int32Array,
): IAutoMovieMeshMorphTarget[] {
  const { skin, positions, normals, indices } = mesh;
  const balls: readonly (IAutoMovieRigJoint & { readonly motion: IAutoMovieRigJointBall })[] =
    (rig.rig.joints ?? []).filter(
      (
        joint,
      ): joint is IAutoMovieRigJoint & { readonly motion: IAutoMovieRigJointBall } =>
        joint.motion.type === "ball",
    );
  if (balls.length === 0 || !skin?.correctives || !normals || !indices)
    return [];
  const meshSkin: IAutoMovieMeshSkin = skin;
  const meshIndices: ArrayLike<number> = indices;
  const { poser, rest, place, mirrored: pairedLimits, blend } = prepared ??
    prepareBodyTargetPoser(mesh, rig);
  const numberOf = RigPose.prepareRigNumbers(poser.rig.coordinates);
  const folds: readonly IAutoMovieMeshSkinCorrectives.IFold[] = skin.correctives.folds;
  const movedAll: ArrayLike<number> = skin.correctives.moved;
  const hasFolds: boolean = folds.length > 0 && movedAll.length > 0;
  const shape: ReturnType<typeof prepareHumanTargetShape> =
    reader ?? prepareHumanTargetShape({ positions, normals, indices });
  const least: number = leastHumanShift(accuracy);
  const support: Int32Array = least > 0
    ? listSwingVertices(meshSkin, movedAll)
    : Int32Array.from({ length: positions.length / 3 }, (_, v): number => v);
  const stride: number = meshSkin.influences ?? 4;

  // Build rig parent and coupling adjacency once so each ball joint restricts
  // `prepareSkinHold` and fold evaluation to the bones and vertices that can
  // actually move relative to each other under that ball's swing.
  const rigJoints: readonly IAutoMovieRigJoint[] = rig.rig.joints ?? [];
  const parentOfBone: ReadonlyMap<string, string> = new Map(
    rigJoints.map((j): [string, string] => [j.child, j.parent]),
  );
  const jointIdByChild: ReadonlyMap<string, string> = new Map(
    rigJoints.map((j): [string, string] => [j.child, j.id]),
  );
  const coupledPeers: Map<string, Set<string>> = buildCoupledJointMap(
    rig.rig.couplings ?? [],
    rigJoints,
    rig.rig.links ?? [],
  );

  interface IBallContext {
    readonly activeVertices: Int32Array;
    readonly ballFolds: readonly IAutoMovieMeshSkinCorrectives.IFold[];
    readonly foldSupport: () => Int32Array;
    readonly hold: (bones: readonly IAutoMovieResolvedBone[], out: Float64Array) => void;
    readonly applyFolds: (
      bones: readonly IAutoMovieResolvedBone[],
      shift: Float64Array,
    ) => void;
  }

  const plainScratch: Float64Array = hasFolds
    ? new Float64Array(positions.length)
    : new Float64Array(0);
  const wideScratch: Float64Array = hasFolds
    ? new Float64Array(positions.length)
    : new Float64Array(0);
  const blendedScratch: Float64Array = hasFolds
    ? new Float64Array(positions.length)
    : new Float64Array(0);
  // A registered body carries one physical point for every indexed vertex.
  // In that case both fold widths can use the same graph and the same bare blend.
  const physical = mesh.physicalVertices;
  const independent: boolean = physical != null &&
    physical.sources.length === 1 &&
    (physical.sources[0]!.count ?? 1) === positions.length / 3 &&
    physical.vertices.length === positions.length / 3 &&
    physical.vertices.every((source, v): boolean => source === v);

  const linesByJoint: ReadonlyMap<string, AutoMovieGeometrySkinning.ISkinBone> =
    new Map(lines.map((line) => [line.joint, line]));
  const restByBone: ReadonlyMap<string, IAutoMovieResolvedBone> = new Map(
    rest.map((one): [string, IAutoMovieResolvedBone] => [one.bone, one]),
  );
  // Reuse one shift buffer per sample step across every ball, axis and direction.
  const shiftBuffers: readonly Float64Array[] = Array.from(
    { length: STEPS },
    () => new Float64Array(positions.length),
  );
  const seenActive: Uint8Array = new Uint8Array(positions.length / 3);
  const dirtyShiftVertices: number[][] = Array.from({ length: STEPS }, () => []);

  function prepareBallContext(ballId: string): IBallContext {
    // Expand from `ballId` through rig couplings to find every joint that can
    // rotate or translate independently when this ball swings.
    const activeJoints: Set<string> = new Set([ballId]);
    const queue: string[] = [ballId];
    for (let q: number = 0; q < queue.length; ++q) {
      const peers = coupledPeers.get(queue[q]!);
      if (!peers) continue;
      for (const peer of peers) {
        if (activeJoints.has(peer)) continue;
        activeJoints.add(peer);
        queue.push(peer);
      }
    }
    const groupByBone: Map<string, number> = new Map();
    let nextGroup: number = 1;
    const groupOfBone = (bone: string): number => {
      const cached: number | undefined = groupByBone.get(bone);
      if (cached !== undefined) return cached;
      const jid: string | undefined = jointIdByChild.get(bone);
      let g: number;
      if (jid !== undefined && activeJoints.has(jid)) {
        g = nextGroup++;
      } else {
        const parentBone: string | undefined = parentOfBone.get(bone);
        g = parentBone === undefined ? 0 : groupOfBone(parentBone);
      }
      groupByBone.set(bone, g);
      return g;
    };
    const slotGroup: Int32Array = new Int32Array(meshSkin.joints.length);
    for (let s: number = 0; s < meshSkin.joints.length; ++s)
      slotGroup[s] = groupOfBone(meshSkin.joints[s]!);

    // Only vertices blending at least two distinct rigid-motion groups can
    // change distance to their bones under this ball's swing.
    const activeList: number[] = [];
    const sBoneIndices = meshSkin.boneIndices;
    const sWeights = meshSkin.weights;
    for (let k: number = 0; k < support.length; ++k) {
      const v: number = support[k]!;
      const off: number = stride * v;
      let firstGroup: number = -1;
      let mixed: boolean = false;
      for (let i: number = 0; i < stride; ++i) {
        if (sWeights[off + i]! <= 0) continue;
        const g: number = slotGroup[sBoneIndices[off + i]!]!;
        if (firstGroup === -1) firstGroup = g;
        else if (g !== firstGroup) {
          mixed = true;
          break;
        }
      }
      if (mixed) activeList.push(v);
    }
    const activeVertices: Int32Array = Int32Array.from(activeList);

    let compactHold: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinHold> | undefined;
    let compactOut: Float64Array = new Float64Array(0);
    let compactBoneIndex: Int32Array = new Int32Array(0);
    let compactBonesBuf: IAutoMovieResolvedBone[] = [];
    const restIndexMap: ReadonlyMap<string, number> = new Map(
      rest.map((b, idx): [string, number] => [b.bone, idx]),
    );
    const hold = (
      bones: readonly IAutoMovieResolvedBone[],
      out: Float64Array,
    ): void => {
      if (activeVertices.length === 0) return;
      if (compactHold === undefined) {
        const count: number = activeVertices.length;
        const cPos: Float64Array = new Float64Array(3 * count);
        const cIdx: Int32Array = new Int32Array(stride * count);
        const cWgt: Float64Array = new Float64Array(stride * count);
        // Compact joint palette to ONLY the slots actually referenced by `activeVertices`
        // (typically 4-8 joints instead of 86), cutting prepareSkinHold setup & eval 6-10x.
        const slotRemap: Int32Array = new Int32Array(meshSkin.joints.length).fill(-1);
        const compactJoints: string[] = [];
        for (let i: number = 0; i < count; ++i) {
          const v: number = activeVertices[i]!;
          const v3: number = 3 * v;
          const i3: number = 3 * i;
          cPos[i3] = positions[v3]!;
          cPos[i3 + 1] = positions[v3 + 1]!;
          cPos[i3 + 2] = positions[v3 + 2]!;
          const vOff: number = stride * v;
          const iOff: number = stride * i;
          for (let s: number = 0; s < stride; ++s) {
            const w: number = sWeights[vOff + s]!;
            cWgt[iOff + s] = w;
            if (w > 0) {
              const oldSlot: number = sBoneIndices[vOff + s]!;
              let mapped: number = slotRemap[oldSlot]!;
              if (mapped < 0) {
                mapped = compactJoints.length;
                slotRemap[oldSlot] = mapped;
                compactJoints.push(meshSkin.joints[oldSlot]!);
              }
              cIdx[iOff + s] = mapped;
            } else {
              cIdx[iOff + s] = 0;
            }
          }
        }
        const compactLines: AutoMovieGeometrySkinning.ISkinBone[] = [];
        const compactRest: IAutoMovieResolvedBone[] = [];
        const restIndices: number[] = [];
        for (let j: number = 0; j < compactJoints.length; ++j) {
          const jName: string = compactJoints[j]!;
          const line = linesByJoint.get(jName);
          if (line !== undefined) compactLines.push(line);
          const rb = restByBone.get(jName);
          if (rb !== undefined) {
            compactRest.push(rb);
            restIndices.push(restIndexMap.get(jName) ?? -1);
          }
        }
        compactBoneIndex = Int32Array.from(restIndices);
        compactBonesBuf = new Array<IAutoMovieResolvedBone>(compactRest.length);
        const compactMesh: IAutoMovieMesh = {
          positions: cPos as unknown as number[],
          normals: null,
          uvs: null,
          indices: null,
          skin: {
            joints: compactJoints,
            boneIndices: cIdx as unknown as number[],
            weights: cWgt as unknown as number[],
            method: meshSkin.method,
            influences: stride,
          },
        };
        compactHold = AutoMovieGeometrySkinning.prepareSkinHold(
          compactMesh,
          compactLines,
          compactRest,
        );
        compactOut = new Float64Array(3 * count);
      }
      // The hold reads only its own joints, including when pose order differs.
      const cLen: number = compactBoneIndex.length;
      let fastOk: boolean = bones.length >= rest.length;
      for (let j: number = 0; j < cLen; ++j) {
        const idx: number = compactBoneIndex[j]!;
        const candidate = idx >= 0 && idx < bones.length ? bones[idx] : undefined;
        if (candidate !== undefined && candidate.bone === rest[idx]!.bone) {
          compactBonesBuf[j] = candidate;
        } else {
          fastOk = false;
          break;
        }
      }
      if (!fastOk) {
        const pending: Map<string, number> = new Map();
        for (let j: number = 0; j < cLen; ++j)
          pending.set(rest[compactBoneIndex[j]!]!.bone, j);
        for (const bone of bones) {
          const name: string = bone.bone;
          const j: number | undefined = pending.get(name);
          if (j === undefined) continue;
          compactBonesBuf[j] = bone;
          pending.delete(name);
          if (pending.size === 0) break;
        }
        fastOk = pending.size === 0;
      }
      compactOut.fill(0);
      compactHold(fastOk ? compactBonesBuf : bones, compactOut);
      for (let i: number = 0; i < activeVertices.length; ++i) {
        const i3: number = 3 * i;
        const x: number = compactOut[i3]!;
        const y: number = compactOut[i3 + 1]!;
        const z: number = compactOut[i3 + 2]!;
        if (x === 0 && y === 0 && z === 0) continue;
        const v3: number = 3 * activeVertices[i]!;
        out[v3] = out[v3]! + x;
        out[v3 + 1] = out[v3 + 1]! + y;
        out[v3 + 2] = out[v3 + 2]! + z;
      }
    };

    // Only folds whose driving swings cross distinct rigid groups can activate
    // during this ball's swing. Build their plain and wider evaluators lazily
    // on the first qualifying (`seen`) sample.
    const ballFolds: readonly IAutoMovieMeshSkinCorrectives.IFold[] = hasFolds
      ? folds.filter((fold) =>
          fold.swings.some((s) => groupOfBone(s.bone) !== groupOfBone(s.parent)),
        )
      : [];
    let foldReady: boolean = false;
    let supportRows: Int32Array | undefined;
    let applyPair: ReturnType<typeof prepareHoistedFoldPair> | undefined;
    let physicalPlain: ReturnType<typeof AutoMovieGeometrySkinning.prepareFoldOffsets> | undefined;

    // Only a held row can enter a fold from outside its rest box. Include
    // all such rows once, regardless of the order or amplitude of samples.
    function foldSupport(): Int32Array {
      if (supportRows !== undefined) return supportRows;
      const filtered: number[] = [];
      if (ballFolds.length !== 0) {
        const held: Uint8Array = new Uint8Array(positions.length / 3);
        for (const v of activeVertices) held[v] = 1;
        for (let i: number = 0; i < movedAll.length; ++i) {
          const v: number = movedAll[i]!;
          if (held[v]) {
            filtered.push(v);
            continue;
          }
          for (const { center, radius } of ballFolds) {
            if (
              Math.abs(positions[3 * v]! - center.x) < radius.x &&
              Math.abs(positions[3 * v + 1]! - center.y) < radius.y &&
              Math.abs(positions[3 * v + 2]! - center.z) < radius.z
            ) {
              filtered.push(v);
              break;
            }
          }
        }
      }
      supportRows = Int32Array.from(filtered);
      return supportRows;
    }

    const ensureFolds = (ballMoved: Int32Array): void => {
      if (foldReady) return;
      if (ballMoved.length === 0) {
        foldReady = true;
        return;
      }
      const ballSmoothFolds: readonly IAutoMovieMeshSkinCorrectives.IFold[] =
        ballFolds.map((fold) => ({
          ...fold,
          passes: Math.round(fold.passes * WIDER),
        }));
      if (independent) {
        applyPair = prepareHoistedFoldPair(
          positions, meshIndices, undefined, ballFolds, ballSmoothFolds,
          ballMoved, rest, blend, blendedScratch,
        );
      } else if (mesh.physicalVertices !== undefined) {
        const ballMesh: IAutoMovieMesh = {
          ...mesh,
          skin: {
            ...meshSkin,
            correctives: {
              moved: ballMoved as unknown as number[],
              folds: [...ballFolds],
            },
          },
        };
        const preparedPlain = AutoMovieGeometrySkinning.prepareFoldOffsets(
          ballMesh,
          rest,
        );
        applyPair = prepareHoistedFoldPair(
          positions,
          meshIndices,
          preparedPlain.groups,
          ballFolds,
          ballSmoothFolds,
          ballMoved,
          rest,
          blend,
          blendedScratch,
        );
        physicalPlain = preparedPlain;
      } else {
        // Without a physicalVertices table, weld only the local fold 1-ring +
        // coincident seam copies in O(V_near + V) instead of full-mesh sorting,
        // and share one hoisted topology + `blend` across both plain and wide folds.
        const local = buildLocalFoldGroups(
          positions,
          meshIndices,
          ballMoved,
        );
        applyPair = prepareHoistedFoldPair(
          positions,
          meshIndices,
          local.groups,
          ballFolds,
          ballSmoothFolds,
          ballMoved,
          rest,
          blend,
          blendedScratch,
          local.patchTris,
        );
      }
      foldReady = true;
    };

    const applyFolds = (
      bones: readonly IAutoMovieResolvedBone[],
      shift: Float64Array,
    ): void => {
      if (ballFolds.length === 0) return;
      const ballMoved: Int32Array = foldSupport();
      ensureFolds(ballMoved);
      if (!applyPair) return;
      for (let i: number = 0; i < ballMoved.length; ++i) {
        const o: number = 3 * ballMoved[i]!;
        plainScratch[o] = 0;
        plainScratch[o + 1] = 0;
        plainScratch[o + 2] = 0;
        wideScratch[o] = 0;
        wideScratch[o + 1] = 0;
        wideScratch[o + 2] = 0;
      }
      applyPair(bones, shift, wideScratch, physicalPlain ? undefined : plainScratch);
      if (physicalPlain) {
        const usual: Float64Array = physicalPlain.offsets(bones);
        for (const v of ballMoved) {
          const o: number = 3 * v;
          plainScratch[o] = usual[o]!;
          plainScratch[o + 1] = usual[o + 1]!;
          plainScratch[o + 2] = usual[o + 2]!;
        }
      }
      for (let i: number = 0; i < ballMoved.length; ++i) {
        const o: number = 3 * ballMoved[i]!;
        shift[o] = shift[o]! + wideScratch[o]! - plainScratch[o]!;
        shift[o + 1] = shift[o + 1]! + wideScratch[o + 1]! - plainScratch[o + 1]!;
        shift[o + 2] = shift[o + 2]! + wideScratch[o + 2]! - plainScratch[o + 2]!;
      }
    };

    return {
      activeVertices,
      ballFolds,
      foldSupport,
      hold,
      applyFolds,
    };
  }

  // Check once whether the rig lines and fold topology are exact sagittal mirrors,
  // then verify local vertex, normal and skin-weight symmetry per ball support so
  // unrelated unmatched midline/face vertices never block limb reflection.
  const sidePartners: Int32Array | undefined =
    partners !== undefined && partners.length === positions.length / 3
      ? partners
      : undefined;
  const canMirrorRig: boolean = sidePartners !== undefined &&
    mirroredLines(lines) &&
    mirroredFolds(folds, restByBone);
  const mirroredVertex = (v: number): boolean => {
    if (sidePartners === undefined) return false;
    const p: number = sidePartners[v]!;
    if (p < 0 || sidePartners[p] !== v) return false;
    const i: number = 3 * v;
    const j: number = 3 * p;
    return (
      positions[i] === positions[j] &&
      positions[i + 1] === positions[j + 1] &&
      positions[i + 2] === -positions[j + 2]! &&
      Math.abs(normals[i]! - normals[j]!) <= MIRROR_TOLERANCE &&
      Math.abs(normals[i + 1]! - normals[j + 1]!) <= MIRROR_TOLERANCE &&
      Math.abs(normals[i + 2]! + normals[j + 2]!) <= MIRROR_TOLERANCE
    );
  };
  const mirroredSubset = (
    leftRows: Int32Array,
    rightRows: Int32Array,
  ): boolean => {
    if (sidePartners === undefined || leftRows.length !== rightRows.length)
      return false;
    const leftSet: Set<number> = new Set(leftRows);
    for (let i: number = 0; i < rightRows.length; ++i) {
      const v: number = rightRows[i]!;
      const p: number = sidePartners[v]!;
      if (p < 0 || !leftSet.delete(p) || !mirroredVertex(v)) return false;
    }
    return isMirroredSkinWeights(meshSkin, sidePartners, rightRows);
  };
  const ballById: ReadonlyMap<string, IAutoMovieRigJoint & { readonly motion: IAutoMovieRigJointBall }> =
    new Map(balls.map((ball) => [ball.id, ball]));
  const ballContexts: Map<string, IBallContext> = new Map();
  const contextOf = (ballId: string): IBallContext => {
    let ctx: IBallContext | undefined = ballContexts.get(ballId);
    if (ctx === undefined) {
      ctx = prepareBallContext(ballId);
      ballContexts.set(ballId, ctx);
    }
    return ctx;
  };
  const solved: Map<string, {
    readonly start: number;
    readonly end: number;
    readonly targets: readonly IAutoMovieMeshMorphTarget[];
  }> = new Map();
  const dirKey = (of: string, axis: "x" | "y", sign: -1 | 1): string =>
    `${of}:${axis}:${sign}`;

  return balls.flatMap(({ id: of, child, parent, motion }) => {
    const mirrorId: string | undefined = canMirrorRig ? mirrorBoneName(of) : undefined;
    const mirrorBall = mirrorId === undefined ? undefined : ballById.get(mirrorId);
    const ballMirrorFlips: { readonly x: -1 | 1; readonly y: -1 | 1 } | null = (() => {
      if (mirrorBall === undefined) return null;
      const bA = restByBone.get(mirrorBall.child);
      const bB = restByBone.get(child);
      const pA = restByBone.get(mirrorBall.parent);
      const pB = restByBone.get(parent);
      if (!bA || !bB || !pA || !pB) return null;
      if (
        !isSagittalMirrorVec(bA.worldPosition, bB.worldPosition) ||
        !isSagittalMirrorQuat(bA.worldRotation, bB.worldRotation) ||
        !isSagittalMirrorVec(pA.worldPosition, pB.worldPosition) ||
        !isSagittalMirrorQuat(pA.worldRotation, pB.worldRotation) ||
        !pairedLimits(mirrorId!, of)
      )
        return null;
      // Compare the world-space ball axis and side under sagittal reflection to derive exact sign flips.
      const axisA: IAutoMovieVector3 = Q.rotateVector(bA.worldRotation, mirrorBall.motion.axis);
      const axisB: IAutoMovieVector3 = Q.rotateVector(bB.worldRotation, motion.axis);
      if (!isSagittalMirrorVec(axisA, axisB)) return null;
      const sideA: IAutoMovieVector3 = Q.rotateVector(bA.worldRotation, mirrorBall.motion.side);
      const sideB: IAutoMovieVector3 = Q.rotateVector(bB.worldRotation, motion.side);
      const negSideB: IAutoMovieVector3 = { x: -sideB.x, y: -sideB.y, z: -sideB.z };
      if (isSagittalMirrorVec(sideA, negSideB)) return { x: 1, y: -1 };
      if (isSagittalMirrorVec(sideA, sideB)) return { x: -1, y: 1 };
      return null;
    })();

    const contextForBall = (): IBallContext => contextOf(of);
    let supportMirrorVerified: boolean | undefined;
    const isBallSupportMirrored = (): boolean => {
      if (supportMirrorVerified !== undefined) return supportMirrorVerified;
      if (mirrorId === undefined || sidePartners === undefined) {
        supportMirrorVerified = false;
        return false;
      }
      const leftCtx: IBallContext = contextOf(mirrorId);
      const rightCtx: IBallContext = contextForBall();
      if (!mirroredSubset(leftCtx.activeVertices, rightCtx.activeVertices)) {
        supportMirrorVerified = false;
        return false;
      }
      if (leftCtx.ballFolds.length !== rightCtx.ballFolds.length) {
        supportMirrorVerified = false;
        return false;
      }
      if (!mirroredSubset(leftCtx.foldSupport(), rightCtx.foldSupport())) {
        supportMirrorVerified = false;
        return false;
      }
      supportMirrorVerified = true;
      return true;
    };

    return (["x", "y"] as const).flatMap((axis) => {
      const coordinate: IAutoMovieRigCoordinate = { of, axis };
      const freedom: IAutoMovieRigFreedom = motion[axis];
      const valueOf = poser.valueOf(coordinate)!;
      const start: number = valueOf(poser.rest);
      return ([-1, 1] as const).flatMap((sign): IAutoMovieMeshMorphTarget[] => {
        const end: number = resolveEnd(
          coordinate,
          freedom,
          start,
          sign,
        );
        if (Math.abs(end - start) <= NEAR) {
          if (canMirrorRig) solved.set(dirKey(of, axis, sign), { start, end, targets: [] });
          return [];
        }
        if (ballMirrorFlips !== null && sidePartners !== undefined) {
          const flip: -1 | 1 = ballMirrorFlips[axis];
          const prior = solved.get(dirKey(mirrorId!, axis, (sign * flip) as -1 | 1));
          if (
            prior !== undefined &&
            Math.abs(start - flip * prior.start) <= 1e-6 &&
            Math.abs((end - start) - flip * (prior.end - prior.start)) <= 1e-5 &&
            isBallSupportMirrored()
          ) {
            if (prior.targets.length === 0) return [];
            const reflected: (IAutoMovieMeshMorphTarget | undefined)[] = prior.targets.map(
              (target, i): IAutoMovieMeshMorphTarget | undefined => {
                const rows = target.indices;
                if (rows != null) {
                  for (let r: number = 0; r < rows.length; ++r)
                    if (!mirroredVertex(rows[r]!)) return undefined;
                }
                const shapeMirrored = reflectHumanShape(target, sidePartners);
                if (shapeMirrored === undefined) return undefined;
                const priorPoints = target.weight!.factors[0]!.curve.points;
                const points = flip < 0
                  ? priorPoints
                      .map(({ source, output }) => ({ source: source === 0 ? 0 : -source, output }))
                      .reverse()
                  : priorPoints;
                return {
                  name: `${of}_swing_${axis}${sign < 0 ? "Low" : "High"}${i + 1}`,
                  ...shapeMirrored,
                  weight: {
                    factors: [{ coordinate, curve: { points } }],
                  },
                };
              },
            );
            if (reflected.every((t): t is IAutoMovieMeshMorphTarget => t !== undefined))
              return reflected;
          }
        }
        const ctx: IBallContext = contextForBall();
        // Only the hold can trigger a swing correction. A rigid row
        // keeps its distance from the bones throughout the turn.
        if (ctx.activeVertices.length === 0) return [];
        // A coupled swing can reach its greatest correction before the endpoint.
        const samples: ISample[] = [];
        for (let i: number = 0; i < STEPS; ++i) {
          const { posed, bones } = place([
            { coordinate, value: start + ((end - start) * (i + 1)) / STEPS },
          ]);
          samples.push({ value: valueOf(posed), ...bend(ctx, bones, i) });
        }
        if (samples.every(({ seen }): boolean => !seen)) {
          if (canMirrorRig) solved.set(dirKey(of, axis, sign), { start, end, targets: [] });
          return [];
        }
        const curves: ReturnType<typeof rampSkinSamples> = rampSkinSamples(
          start,
          samples.map(({ value }) => value),
        );
        const targets: IAutoMovieMeshMorphTarget[] = samples.map(({ shift }, i): IAutoMovieMeshMorphTarget => {
          const moved: number[] = [];
          const candidates: readonly number[] =
            least > 0 ? dirtyShiftVertices[i]! : Array.from(support);
          for (let k: number = 0; k < candidates.length; ++k) {
            const v: number = candidates[k]!;
            if (reaches(shift, v, least)) moved.push(v);
          }
          if (least > 0 && moved.length > 1) moved.sort((a, b) => a - b);
          return {
            name: `${of}_swing_${axis}${sign < 0 ? "Low" : "High"}${i + 1}`,
            ...shape(shift, moved),
            weight: {
              factors: [{ coordinate, curve: { points: curves[i]! } }],
            },
          };
        });
        if (canMirrorRig) solved.set(dirKey(of, axis, sign), { start, end, targets });
        return targets;
      });
    });
  });

  /**
   * Read the farthest angle admitted along one side of a ball axis from the
   * rig's own coordinate-settling law without posing the skeleton.
   */
  function resolveEnd(
    coordinate: IAutoMovieRigCoordinate,
    freedom: IAutoMovieRigFreedom,
    start: number,
    sign: -1 | 1,
  ): number {
    const bound: number = freedom.range === null
      ? start + sign * 180
      : sign < 0
        ? Math.max(start - 180, freedom.range.least)
        : Math.min(start + 180, freedom.range.most);
    if ((bound - start) * sign <= NEAR) return start;
    const index: number = numberOf(coordinate);
    if (index < 0) return start;
    const admit = (value: number): number =>
      RigPose.settleRigValues(
        poser.rig,
        { values: [{ coordinate, value }] },
        numberOf,
      )[index]!;
    const taken: number = admit(bound);
    if (Math.abs(taken - bound) <= NEAR) return bound;
    if ((taken - start) * sign > NEAR && Math.abs(admit(taken) - taken) <= NEAR)
      return taken;
    let lo: number = start;
    let hi: number = bound;
    while (Math.abs(hi - lo) > NEAR) {
      const mid: number = (lo + hi) / 2;
      if (Math.abs(admit(mid) - mid) <= NEAR) lo = mid;
      else hi = mid;
    }
    return lo;
  }

  /** What one pose needs beside the blend and the folds that every pose has. */
  function bend(
    ctx: IBallContext,
    bones: readonly IAutoMovieResolvedBone[],
    bufferIndex: number,
  ): Omit<ISample, "value"> {
    const shift: Float64Array = shiftBuffers[bufferIndex]!;
    const dirty: number[] = dirtyShiftVertices[bufferIndex]!;
    for (let i: number = 0; i < dirty.length; ++i) {
      const o: number = 3 * dirty[i]!;
      shift[o] = 0;
      shift[o + 1] = 0;
      shift[o + 2] = 0;
    }
    dirty.length = 0;
    ctx.hold(bones, shift);
    let seen: boolean = false;
    const active: Int32Array = ctx.activeVertices;
    for (let i: number = 0; i < active.length; ++i) {
      const v: number = active[i]!;
      const o: number = 3 * v;
      const x: number = shift[o]!;
      const y: number = shift[o + 1]!;
      const z: number = shift[o + 2]!;
      if (x === 0 && y === 0 && z === 0) continue;
      dirty.push(v);
      if (x * x + y * y + z * z >= SEEN * SEEN) seen = true;
    }
    if (!seen) return { seen, shift };
    ctx.applyFolds(bones, shift);
    if (ctx.ballFolds.length > 0) {
      const foldVerts: Int32Array = ctx.foldSupport();
      for (let i: number = 0; i < dirty.length; ++i) seenActive[dirty[i]!] = 1;
      for (let i: number = 0; i < foldVerts.length; ++i) {
        const v: number = foldVerts[i]!;
        if (seenActive[v] === 0) {
          seenActive[v] = 1;
          dirty.push(v);
        }
      }
      for (let i: number = 0; i < dirty.length; ++i) seenActive[dirty[i]!] = 0;
    }
    return { seen, shift };
  }
}

/** Build undirected adjacency across rig joint IDs linked by any coupling. */
function buildCoupledJointMap(
  couplings: readonly IAutoMovieRigCoupling[],
  joints: readonly IAutoMovieRigJoint[],
  links: readonly { readonly id: string; readonly sites?: readonly { readonly id: string }[] }[],
): Map<string, Set<string>> {
  const peers: Map<string, Set<string>> = new Map();
  const link = (names: readonly string[]): void => {
    if (names.length < 2) return;
    for (let i: number = 0; i < names.length; ++i) {
      const a: string = names[i]!;
      let set: Set<string> | undefined = peers.get(a);
      if (set === undefined) {
        set = new Set();
        peers.set(a, set);
      }
      for (let j: number = 0; j < names.length; ++j)
        if (i !== j) set.add(names[j]!);
    }
  };
  let siteToLink: Map<string, string> | undefined;
  let jointByChild: Map<string, IAutoMovieRigJoint> | undefined;
  const resolveLinkChain = (target: string): string[] => {
    if (siteToLink === undefined) {
      siteToLink = new Map();
      for (const entry of links) {
        siteToLink.set(entry.id, entry.id);
        for (const site of entry.sites ?? []) siteToLink.set(site.id, entry.id);
      }
      jointByChild = new Map(joints.map((j): [string, IAutoMovieRigJoint] => [j.child, j]));
    }
    const chain: string[] = [];
    let current: string | undefined = siteToLink.get(target) ?? target;
    const seen: Set<string> = new Set();
    while (current !== undefined && !seen.has(current)) {
      seen.add(current);
      const joint: IAutoMovieRigJoint | undefined = jointByChild!.get(current);
      if (joint === undefined) break;
      chain.push(joint.id);
      current = joint.parent;
    }
    return chain;
  };
  for (const tie of couplings) {
    const names: string[] = [];
    if ("while" in tie && tie.while)
      for (const term of tie.while) names.push(term.coordinate.of);
    if (tie.type === "sum") {
      for (const term of tie.terms) {
        names.push(term.coordinate.of);
        if (term.times) names.push(term.times.of);
      }
      if (tie.holds) names.push(tie.holds.of);
    } else if (tie.type === "latch") {
      names.push(tie.locked.of, tie.by.of);
    } else if (tie.type === "loop") {
      names.push(...resolveLinkChain(tie.a), ...resolveLinkChain(tie.b));
    } else if (tie.type === "swing") {
      names.push(tie.ball, tie.follower.of);
    } else {
      names.push(tie.leader.of, tie.follower.of);
    }
    link([...new Set(names)]);
  }
  return peers;
}

/** Whether every bone line has an exact sagittal mirror on its opposite side. */
function mirroredLines(
  lines: readonly AutoMovieGeometrySkinning.ISkinBone[],
): boolean {
  const byJoint: ReadonlyMap<string, AutoMovieGeometrySkinning.ISkinBone> = new Map(
    lines.map((line) => [line.joint, line]),
  );
  for (const { joint, pieces } of lines) {
    const mirror: string | undefined = mirrorBoneName(joint);
    if (mirror === undefined) continue;
    const other = byJoint.get(mirror);
    if (other === undefined || other.pieces.length !== pieces.length)
      return false;
    for (let i: number = 0; i < pieces.length; ++i)
      if (
        !isSagittalMirrorVec(pieces[i]!.from, other.pieces[i]!.from) ||
        !isSagittalMirrorVec(pieces[i]!.to, other.pieces[i]!.to)
      )
        return false;
  }
  return true;
}

/** Whether the skin fold patches and their driving swings are exact sagittal mirrors. */
function mirroredFolds(
  folds: readonly IAutoMovieMeshSkinCorrectives.IFold[],
  restByBone: ReadonlyMap<string, IAutoMovieResolvedBone>,
): boolean {
  if (folds.length === 0) return true;
  const swap = (name: string): string => mirrorBoneName(name) ?? name;
  const tol: number = 1e-5;
  const matchSwing = (
    a: IAutoMovieMeshSkinCorrectives.ISwing,
    b: IAutoMovieMeshSkinCorrectives.ISwing,
  ): boolean => {
    if (swap(a.bone) !== b.bone || swap(a.parent) !== b.parent) return false;
    const boneA = restByBone.get(a.bone);
    const boneB = restByBone.get(b.bone);
    const parentA = restByBone.get(a.parent);
    const parentB = restByBone.get(b.parent);
    if (!boneA || !boneB || !parentA || !parentB) return false;
    return (
      isSagittalMirrorVec(
        Q.rotateVector(boneA.worldRotation, a.axis),
        Q.rotateVector(boneB.worldRotation, b.axis),
        tol,
      ) &&
      isSagittalMirrorVec(
        Q.rotateVector(parentA.worldRotation, a.toward),
        Q.rotateVector(parentB.worldRotation, b.toward),
        tol,
      )
    );
  };
  const matchFold = (
    a: IAutoMovieMeshSkinCorrectives.IFold,
    b: IAutoMovieMeshSkinCorrectives.IFold,
  ): boolean =>
    a.passes === b.passes &&
    Math.abs(a.plateau - b.plateau) <= tol &&
    Math.abs(a.share - b.share) <= tol &&
    Math.abs(a.from - b.from) <= tol &&
    Math.abs(a.to - b.to) <= tol &&
    Math.abs(a.radius.x - b.radius.x) <= tol &&
    Math.abs(a.radius.y - b.radius.y) <= tol &&
    Math.abs(a.radius.z - b.radius.z) <= tol &&
    isSagittalMirrorVec(a.center, b.center, tol) &&
    a.swings.length === b.swings.length &&
    a.swings.every((sa) => b.swings.some((sb) => matchSwing(sa, sb)));
  const byBone: Map<string, IAutoMovieMeshSkinCorrectives.IFold[]> = new Map();
  for (let i: number = 0; i < folds.length; ++i) {
    const fold: IAutoMovieMeshSkinCorrectives.IFold = folds[i]!;
    const key: string = fold.swings[0]?.bone ?? "";
    let list = byBone.get(key);
    if (list === undefined) {
      list = [];
      byBone.set(key, list);
    }
    list.push(fold);
  }
  for (let i: number = 0; i < folds.length; ++i) {
    const fold: IAutoMovieMeshSkinCorrectives.IFold = folds[i]!;
    const mirrorKey: string = fold.swings[0] === undefined ? "" : swap(fold.swings[0].bone);
    const candidates = byBone.get(mirrorKey);
    if (candidates === undefined || !candidates.some((other) => matchFold(fold, other))) {
      return false;
    }
  }
  return true;
}

function reaches(shift: Float64Array, v: number, threshold: number): boolean {
  const x: number = shift[3 * v]!;
  const y: number = shift[3 * v + 1]!;
  const z: number = shift[3 * v + 2]!;
  if (x === 0 && y === 0 && z === 0) return threshold <= 0;
  return AutoMovieGeometryMath.hypot(x, y, z) >= threshold;
}

interface IIndexedFoldSwing {
  readonly swing: IAutoMovieMeshSkinCorrectives.ISwing;
  readonly boneIndex: number;
  readonly parentIndex: number;
  readonly restDirection: IAutoMovieVector3;
}

/**
 * Weld exact coincident vertices only for the 1-ring around `movedAll` (plus
 * any external vertex at an identical 3D coordinate), matching `weldPoints(positions, 0)`
 * over the fold neighborhood without hashing or sorting untouched body vertices.
 */
function buildLocalFoldGroups(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  movedAll: ArrayLike<number>,
): { readonly groups: Int32Array; readonly patchTris: Int32Array } {
  const vertexCount: number = positions.length / 3;
  const isMoved: Uint8Array = new Uint8Array(vertexCount);
  for (let i: number = 0; i < movedAll.length; ++i) isMoved[movedAll[i]!] = 1;
  const near: Uint8Array = new Uint8Array(vertexCount);
  const patchTrisList: number[] = [];
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    if (!isMoved[a] && !isMoved[b] && !isMoved[c]) continue;
    near[a] = 1;
    near[b] = 1;
    near[c] = 1;
    patchTrisList.push(a, b, c);
  }
  const groups: Int32Array = new Int32Array(vertexCount).fill(-1);
  // Spatial bucket hash keyed on quantized integer coordinates with exact Float64 equality
  // on collision (zero string allocations).
  const byBucket: Map<number, number[]> = new Map();
  const bucketKey = (x: number, y: number, z: number): number => {
    const ix: number = Math.round(x * 1e4);
    const iy: number = Math.round(y * 1e4);
    const iz: number = Math.round(z * 1e4);
    return ((ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791)) | 0;
  };
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let v: number = 0; v < vertexCount; ++v) {
    if (!near[v]) continue;
    const o: number = 3 * v;
    const x: number = positions[o]!;
    const y: number = positions[o + 1]!;
    const z: number = positions[o + 2]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    const key: number = bucketKey(x, y, z);
    let list: number[] | undefined = byBucket.get(key);
    if (list === undefined) {
      byBucket.set(key, [v]);
      groups[v] = v;
    } else {
      let matched: number = -1;
      for (let i: number = 0; i < list.length; ++i) {
        const u: number = list[i]!;
        const uo: number = 3 * u;
        if (
          positions[uo] === x &&
          positions[uo + 1] === y &&
          positions[uo + 2] === z
        ) {
          matched = u;
          break;
        }
      }
      if (matched >= 0) {
        groups[v] = matched;
      } else {
        list.push(v);
        groups[v] = v;
      }
    }
  }
  if (byBucket.size > 0) {
    for (let v: number = 0; v < vertexCount; ++v) {
      if (near[v]) continue;
      const o: number = 3 * v;
      const x: number = positions[o]!;
      if (x < minX || x > maxX) continue;
      const y: number = positions[o + 1]!;
      if (y < minY || y > maxY) continue;
      const z: number = positions[o + 2]!;
      if (z < minZ || z > maxZ) continue;
      const list: number[] | undefined = byBucket.get(bucketKey(x, y, z));
      if (list === undefined) continue;
      for (let i: number = 0; i < list.length; ++i) {
        const u: number = list[i]!;
        const uo: number = 3 * u;
        if (
          positions[uo] === x &&
          positions[uo + 1] === y &&
          positions[uo + 2] === z
        ) {
          groups[v] = u;
          break;
        }
      }
    }
  }
  return { groups, patchTris: Int32Array.from(patchTrisList) };
}

/**
 * Hoist invariant rest seam groups, directed fold-patch neighbor CSR, indexed
 * fold swings, and bare skinning/Jacobian evaluators once so both plain (rest)
 * and wide (held) fold evaluations share one topology and `blend` evaluator.
 */
function prepareHoistedFoldPair(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  groups: Int32Array | undefined,
  plainFolds: readonly IAutoMovieMeshSkinCorrectives.IFold[],
  wideFolds: readonly IAutoMovieMeshSkinCorrectives.IFold[],
  movedAll: ArrayLike<number>,
  rest: readonly IAutoMovieResolvedBone[],
  skinInto: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto>,
  blendedFull: Float64Array,
  precomputedPatchTris?: Int32Array,
): (
  posed: readonly IAutoMovieResolvedBone[],
  shift: Float64Array,
  wide: Float64Array,
  plain: Float64Array | undefined,
) => void {
  const vertexCount: number = positions.length / 3;
  const foldCount: number = plainFolds.length;

  const restIndexByName: ReadonlyMap<string, number> = new Map(
    rest.map((entry, index): readonly [string, number] => [entry.bone, index]),
  );
  const indexedSwings: readonly (readonly IIndexedFoldSwing[])[] = plainFolds.map(
    (
      { swings }: IAutoMovieMeshSkinCorrectives.IFold,
    ): readonly IIndexedFoldSwing[] =>
      swings.map((swing): IIndexedFoldSwing => {
        const boneIndex: number | undefined = restIndexByName.get(swing.bone);
        if (boneIndex === undefined)
          throw new Error(`A skin's folds read "${swing.bone}", which the pose lacks.`);
        const parentIndex: number | undefined = restIndexByName.get(swing.parent);
        if (parentIndex === undefined)
          throw new Error(`A skin's folds read "${swing.parent}", which the pose lacks.`);
        const restDirection: IAutoMovieVector3 = Q.rotateVector(
          Q.multiply(Q.inverse(rest[parentIndex]!.worldRotation), rest[boneIndex]!.worldRotation),
          swing.axis,
        );
        return { swing, boneIndex, parentIndex, restDirection };
      }),
  );

  // Mark moved vertices and their 1-ring triangle neighborhood once.
  const isMoved: Uint8Array = new Uint8Array(vertexCount);
  for (let i: number = 0; i < movedAll.length; ++i) isMoved[movedAll[i]!] = 1;
  const near: Uint8Array = new Uint8Array(vertexCount);
  let patchTris: Int32Array;
  if (precomputedPatchTris !== undefined) {
    patchTris = precomputedPatchTris;
    for (let t: number = 0; t < patchTris.length; ++t) near[patchTris[t]!] = 1;
  } else {
    const list: number[] = [];
    for (let t: number = 0; t < indices.length; t += 3) {
      const a: number = indices[t]!;
      const b: number = indices[t + 1]!;
      const c: number = indices[t + 2]!;
      if (!isMoved[a] && !isMoved[b] && !isMoved[c]) continue;
      near[a] = 1;
      near[b] = 1;
      near[c] = 1;
      list.push(a, b, c);
    }
    patchTris = Int32Array.from(list);
  }

  // Compact the fold's physical groups in patch order. Include every
  // copy of each point, even copies outside the incident faces.
  const index: Int32Array = new Int32Array(vertexCount).fill(-1);
  let groupCount = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const id = groups === undefined ? v : groups[v]!;
    if (near[v] && id >= 0 && index[id] === -1) index[id] = groupCount++;
  }
  const groupOf: Int32Array = new Int32Array(vertexCount).fill(-1);
  const groupCounts: Int32Array = new Int32Array(groupCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const id: number = groups === undefined ? v : groups[v]!;
    if (id < 0) continue;
    const g: number = index[id]!;
    if (g >= 0) {
      groupOf[v] = g;
      groupCounts[g] = groupCounts[g]! + 1;
    }
  }
  const groupOffsets: Int32Array = new Int32Array(groupCount + 1);
  for (let g: number = 0; g < groupCount; ++g)
    groupOffsets[g + 1] = groupOffsets[g]! + groupCounts[g]!;
  const groupVertices: Int32Array = new Int32Array(groupOffsets[groupCount]!);
  const groupCursor: Int32Array = groupOffsets.slice(0, groupCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const g: number = groupOf[v]!;
    if (g < 0) continue;
    const write: number = groupCursor[g]!;
    groupCursor[g] = write + 1;
    groupVertices[write] = v;
  }

  // Candidate fold groups: every copy of the physical point belongs to `movedAll`.
  const allMovedGroup: Uint8Array = new Uint8Array(groupCount);
  const candidateGroups: number[] = [];
  for (let g: number = 0; g < groupCount; ++g) {
    const gStart: number = groupOffsets[g]!;
    const gEnd: number = groupOffsets[g + 1]!;
    let ok: boolean = gStart < gEnd;
    for (let p: number = gStart; p < gEnd; ++p) {
      if (!isMoved[groupVertices[p]!]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      allMovedGroup[g] = 1;
      candidateGroups.push(g);
    }
  }

  // Build deduplicated directed neighbor CSR for fold-neighborhood groups using `patchTris` only.
  const rawCounts: Int32Array = new Int32Array(groupCount);
  for (let t: number = 0; t < patchTris.length; t += 3) {
    const ga: number = groupOf[patchTris[t]!]!;
    const gb: number = groupOf[patchTris[t + 1]!]!;
    const gc: number = groupOf[patchTris[t + 2]!]!;
    if (allMovedGroup[ga]) rawCounts[ga] = rawCounts[ga]! + 2;
    if (allMovedGroup[gb]) rawCounts[gb] = rawCounts[gb]! + 2;
    if (allMovedGroup[gc]) rawCounts[gc] = rawCounts[gc]! + 2;
  }
  const rawOffsets: Int32Array = new Int32Array(groupCount + 1);
  for (let g: number = 0; g < groupCount; ++g)
    rawOffsets[g + 1] = rawOffsets[g]! + rawCounts[g]!;
  const rawNeighbors: Int32Array = new Int32Array(rawOffsets[groupCount]!);
  const rawCursor: Int32Array = rawOffsets.slice(0, groupCount);
  for (let t: number = 0; t < patchTris.length; t += 3) {
    const ga: number = groupOf[patchTris[t]!]!;
    const gb: number = groupOf[patchTris[t + 1]!]!;
    const gc: number = groupOf[patchTris[t + 2]!]!;
    if (allMovedGroup[ga]) {
      let pa: number = rawCursor[ga]!;
      rawNeighbors[pa++] = gb;
      rawNeighbors[pa++] = gc;
      rawCursor[ga] = pa;
    }
    if (allMovedGroup[gb]) {
      let pb: number = rawCursor[gb]!;
      rawNeighbors[pb++] = gc;
      rawNeighbors[pb++] = ga;
      rawCursor[gb] = pb;
    }
    if (allMovedGroup[gc]) {
      let pc: number = rawCursor[gc]!;
      rawNeighbors[pc++] = ga;
      rawNeighbors[pc++] = gb;
      rawCursor[gc] = pc;
    }
  }
  const seenNb: Int32Array = new Int32Array(groupCount).fill(-1);
  const neighborOffsets: Int32Array = new Int32Array(groupCount + 1);
  let nbWrite: number = 0;
  for (let g: number = 0; g < groupCount; ++g) {
    neighborOffsets[g] = nbWrite;
    const end: number = rawOffsets[g + 1]!;
    for (let k: number = rawOffsets[g]!; k < end; ++k) {
      const nb: number = rawNeighbors[k]!;
      if (seenNb[nb] === g) continue;
      seenNb[nb] = g;
      rawNeighbors[nbWrite++] = nb;
    }
  }
  neighborOffsets[groupCount] = nbWrite;
  const neighbors: Int32Array = rawNeighbors.subarray(0, nbWrite);

  // Representative source vertex for each welded group (first vertex in ascending order).
  const groupRep: Int32Array = new Int32Array(groupCount);
  for (let g: number = 0; g < groupCount; ++g)
    groupRep[g] = groupVertices[groupOffsets[g]!]!;

  // Call-scoped scratch buffers reused across swing samples.
  const gains: Float64Array = new Float64Array(foldCount);
  const groupShares: Float64Array = new Float64Array(groupCount);
  const groupTurns: Uint32Array = new Uint32Array(groupCount);
  const activeGroups: Int32Array = new Int32Array(candidateGroups.length);
  const groupStamp: Int32Array = new Int32Array(groupCount);
  const includedGroups: Int32Array = new Int32Array(groupCount);
  const points: Float64Array = new Float64Array(3 * groupCount);
  const next: Float64Array = new Float64Array(3 * groupCount);
  const matrices: Float64Array = new Float64Array(9 * candidateGroups.length);
  const subsetBuf: Int32Array = new Int32Array(groupCount);
  let stamp: number = 0;

  // A pose determines the bend. The two widths differ only in pass
  // counts and in the positions at which their support is sampled.
  return (posed, shift, wide, plain): void => {
    const resolveRotation = AutoMovieGeometrySkinning.prepareBoneRotation(posed);
    let anyGain: boolean = false;
    for (let k: number = 0; k < foldCount; ++k) {
      const fold: IAutoMovieMeshSkinCorrectives.IFold = plainFolds[k]!;
      const swings: readonly IIndexedFoldSwing[] = indexedSwings[k]!;
      let maxBend: number = -Infinity;
      for (let s: number = 0; s < swings.length; ++s) {
        const entry: IIndexedFoldSwing = swings[s]!;
        const now: IAutoMovieVector3 = Q.rotateVector(
          Q.multiply(
            Q.inverse(resolveRotation(entry.swing.parent, entry.parentIndex)),
            resolveRotation(entry.swing.bone, entry.boneIndex),
          ),
          entry.swing.axis,
        );
        const bendVal: number = foldBendOf(
          now,
          entry.restDirection,
          entry.swing.toward,
        );
        if (bendVal > maxBend) maxBend = bendVal;
      }
      const gain: number = U.smoothstep(
        Math.min(1, Math.max(0, (maxBend - fold.from) / (fold.to - fold.from))),
      );
      gains[k] = gain;
      if (gain !== 0) anyGain = true;
    }
    if (!anyGain) return;
    evaluate(wideFolds, posed, shift, wide);
    if (plain) evaluate(plainFolds, posed, undefined, plain);
  };

  function evaluate(
    folds: readonly IAutoMovieMeshSkinCorrectives.IFold[],
    posed: readonly IAutoMovieResolvedBone[],
    shift: Float64Array | undefined,
    offsets: Float64Array,
  ): void {
    ++stamp;
    let activeCount: number = 0;
    let includedCount: number = 0;
    let mostPasses: number = 0;
    for (let ci: number = 0; ci < candidateGroups.length; ++ci) {
      const g: number = candidateGroups[ci]!;
      if (neighborOffsets[g] === neighborOffsets[g + 1]) continue;
      const v: number = groupRep[g]!;
      const px: number = shift === undefined ? positions[3 * v]! : positions[3 * v]! + shift[3 * v]!;
      const py: number = shift === undefined ? positions[3 * v + 1]! : positions[3 * v + 1]! + shift[3 * v + 1]!;
      const pz: number = shift === undefined ? positions[3 * v + 2]! : positions[3 * v + 2]! + shift[3 * v + 2]!;
      let best: number = 0;
      let passCount: number = 0;
      for (let k: number = 0; k < foldCount; ++k) {
        const gain: number = gains[k]!;
        if (gain === 0) continue;
        const { center, radius, plateau, share: whole, passes } = folds[k]!;
        const s: number =
          whole *
          foldBell((px - center.x) / radius.x, plateau) *
          foldBell((py - center.y) / radius.y, plateau) *
          foldBell((pz - center.z) / radius.z, plateau);
        if (s <= 0) continue;
        const weighted: number = gain * s;
        if (weighted <= best) continue;
        best = weighted;
        passCount = passes;
      }
      if (passCount <= 0) continue;
      groupShares[g] = best;
      groupTurns[g] = passCount;
      activeGroups[activeCount] = g;
      ++activeCount;
      if (passCount > mostPasses) mostPasses = passCount;
      if (groupStamp[g] !== stamp) {
        groupStamp[g] = stamp;
        includedGroups[includedCount] = g;
        subsetBuf[includedCount] = v;
        ++includedCount;
      }
    }
    if (activeCount === 0) return;

    for (let a: number = 0; a < activeCount; ++a) {
      const g: number = activeGroups[a]!;
      const nEnd: number = neighborOffsets[g + 1]!;
      for (let k: number = neighborOffsets[g]!; k < nEnd; ++k) {
        const nb: number = neighbors[k]!;
        if (groupStamp[nb] !== stamp) {
          groupStamp[nb] = stamp;
          includedGroups[includedCount] = nb;
          subsetBuf[includedCount] = groupRep[nb]!;
          ++includedCount;
        }
      }
    }

    const subset: Int32Array = subsetBuf.subarray(0, includedCount);
    // Active representatives precede their neighbours, which need positions alone.
    skinInto(
      posed,
      blendedFull,
      undefined,
      subset,
      shift,
      matrices.subarray(0, 9 * activeCount),
    );

    for (let ii: number = 0; ii < includedCount; ++ii) {
      const g: number = includedGroups[ii]!;
      const v: number = groupRep[g]!;
      const pOff: number = 3 * g;
      const vOff: number = 3 * v;
      points[pOff] = blendedFull[vOff]!;
      points[pOff + 1] = blendedFull[vOff + 1]!;
      points[pOff + 2] = blendedFull[vOff + 2]!;
    }

    for (let pass: number = 0; pass < mostPasses; ++pass) {
      for (let a: number = 0; a < activeCount; ++a) {
        const g: number = activeGroups[a]!;
        if (groupTurns[g]! <= pass) continue;
        let sx: number = 0;
        let sy: number = 0;
        let sz: number = 0;
        const start: number = neighborOffsets[g]!;
        const end: number = neighborOffsets[g + 1]!;
        for (let k: number = start; k < end; ++k) {
          const at: number = 3 * neighbors[k]!;
          sx += points[at]!;
          sy += points[at + 1]!;
          sz += points[at + 2]!;
        }
        const s: number = groupShares[g]!;
        const each: number = s / (end - start);
        const o: number = 3 * g;
        next[o] = (1 - s) * points[o]! + each * sx;
        next[o + 1] = (1 - s) * points[o + 1]! + each * sy;
        next[o + 2] = (1 - s) * points[o + 2]! + each * sz;
      }
      for (let a: number = 0; a < activeCount; ++a) {
        const g: number = activeGroups[a]!;
        if (groupTurns[g]! <= pass) continue;
        const o: number = 3 * g;
        points[o] = next[o]!;
        points[o + 1] = next[o + 1]!;
        points[o + 2] = next[o + 2]!;
      }
    }

    for (let a: number = 0; a < activeCount; ++a) {
      const g: number = activeGroups[a]!;
      const rep: number = groupRep[g]!;
      const gOff: number = 3 * g;
      const rOff: number = 3 * rep;
      const dx: number = points[gOff]! - blendedFull[rOff]!;
      const dy: number = points[gOff + 1]! - blendedFull[rOff + 1]!;
      const dz: number = points[gOff + 2]! - blendedFull[rOff + 2]!;
      const gStart: number = groupOffsets[g]!;
      const gEnd: number = groupOffsets[g + 1]!;
      for (let p: number = gStart; p < gEnd; ++p)
        restoreSkinShift(matrices, 9 * a, dx, dy, dz, offsets, 3 * groupVertices[p]!);
    }
  }
}

function foldBell(distance: number, plateau: number): number {
  return U.smoothstep(
    Math.min(1, Math.max(0, (1 - Math.abs(distance)) / (1 - plateau))),
  );
}

function foldBendOf(
  now: IAutoMovieVector3,
  restDir: IAutoMovieVector3,
  toward: IAutoMovieVector3,
): number {
  const angle: number =
    2 *
    AutoMovieGeometryMath.atan2(
      AutoMovieGeometryMath.hypot(now.x - restDir.x, now.y - restDir.y, now.z - restDir.z),
      AutoMovieGeometryMath.hypot(now.x + restDir.x, now.y + restDir.y, now.z + restDir.z),
    );
  const along: number = now.x * restDir.x +
    now.y * restDir.y +
    now.z * restDir.z;
  const x: number = now.x - along * restDir.x;
  const y: number = now.y - along * restDir.y;
  const z: number = now.z - along * restDir.z;
  const across: number = AutoMovieGeometryMath.hypot(x, y, z);
  return across === 0
    ? 0
    : (angle * Math.max(0, x * toward.x + y * toward.y + z * toward.z)) / across;
}

/** The end of a swing is found to this angle, degrees. A thigh of half a metre then ends within a tenth of a millimetre. */
const NEAR: number = 0.01;

/** Shapes from rest to one end of a swing. Own: with three, the swing between two is straight enough. */
const STEPS: number = 3;

/** Way that the skin has to come back before a side of a ball gets shapes, metres. Own. */
const SEEN: number = 0.01;

/**
 * Passes over those of a drawn fold. Derived: a pass with the share 1/2 spreads by the variance
 * 1/4 of an edge, so 0.58 passes for each squared edge in the reach spread by the plateau of a
 * fold, 0.38 of its reach. A drawn fold has 0.25 (`deriveSkinFolds`).
 */
const WIDER: number = 2.3;

/** One angle of a swing. */
interface ISample {
  /** The angle that the ball took, degrees. */
  readonly value: number;

  /** Whether any vertex reached the visible hold threshold before folding. */
  readonly seen: boolean;

  /**
   * Displacements in metres after applying the difference between the
   * wide and ordinary folds. Each vertex occupies three consecutive
   * components. The next swing direction reuses this sample buffer,
   * so copy the active rows into the target before advancing.
   */
  readonly shift: Float64Array;
}
