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
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigCoordinate,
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
import { hasMirroredCouplings } from "./hasMirroredCouplings";
import { isFullMirror } from "./isFullMirror";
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
  const { poser, rest, place, blend } = prepared ??
    prepareBodyTargetPoser(mesh, rig);
  const numberOf = RigPose.prepareRigNumbers(poser.rig.coordinates);
  const hold: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinHold> =
    AutoMovieGeometrySkinning.prepareSkinHold(mesh, lines, rest);
  const folds: readonly IAutoMovieMeshSkinCorrectives.IFold[] = skin.correctives.folds;
  const movedAll: ArrayLike<number> = skin.correctives.moved;
  const hasFolds: boolean = folds.length > 0 && movedAll.length > 0;
  const plain = hasFolds
    ? AutoMovieGeometrySkinning.prepareFoldOffsets(mesh, rest)
    : undefined;
  const smoothFolds: readonly IAutoMovieMeshSkinCorrectives.IFold[] = folds.map(
    (fold) => ({
      ...fold,
      passes: Math.round(fold.passes * WIDER),
    }),
  );
  const shape: ReturnType<typeof prepareHumanTargetShape> =
    reader ?? prepareHumanTargetShape({ positions, normals, indices });
  const least: number = leastHumanShift(accuracy);
  const support: Int32Array = least > 0
    ? listSwingVertices(meshSkin, movedAll)
    : Int32Array.from({ length: positions.length / 3 }, (_, v): number => v);

  // Hoist invariant rest-bone lookup, fold swings, welded seam groups, directed
  // fold-patch neighbor CSR, and bare skinning/Jacobian evaluators once for the
  // whole preparation so qualifying swing samples never rebuild fold evaluators.
  const hoistedWideFolds: ((
    bones: readonly IAutoMovieResolvedBone[],
    shift: Float64Array,
    wideOut: Float64Array,
  ) => void) | undefined = hasFolds
    ? prepareHoistedFoldPatch(
        positions,
        meshIndices,
        plain!.groups,
        smoothFolds,
        movedAll,
        rest,
        blend,
      )
    : undefined;
  const wideScratch: Float64Array = hasFolds
    ? new Float64Array(positions.length)
    : new Float64Array(0);
  // Reuse one shift buffer per sample step across every ball, axis and direction.
  const shiftBuffers: readonly Float64Array[] = Array.from(
    { length: STEPS },
    () => new Float64Array(positions.length),
  );

  // Check once whether the entire mesh, skin weights, bone lines and fold topology are
  // exact sagittal mirrors so right-side ball swings can reflect solved left-side targets.
  const fullPartners: Int32Array | undefined = isFullMirror(partners) ? partners : undefined;
  const restByBone: ReadonlyMap<string, IAutoMovieResolvedBone> = new Map(
    rest.map((one): [string, IAutoMovieResolvedBone] => [one.bone, one]),
  );
  const canMirrorMesh: boolean = fullPartners !== undefined &&
    mirroredLines(lines) &&
    mirroredFolds(folds, restByBone) &&
    isMirroredSkinWeights(meshSkin, fullPartners, support);
  const ballById: ReadonlyMap<string, IAutoMovieRigJoint & { readonly motion: IAutoMovieRigJointBall }> =
    new Map(balls.map((ball) => [ball.id, ball]));
  const solved: Map<string, {
    readonly start: number;
    readonly end: number;
    readonly targets: readonly IAutoMovieMeshMorphTarget[];
  }> = new Map();
  const dirKey = (of: string, axis: "x" | "y", sign: -1 | 1): string =>
    `${of}:${axis}:${sign}`;

  return balls.flatMap(({ id: of, child, parent, motion }) => {
    const mirrorId: string | undefined = canMirrorMesh ? mirrorBoneName(of) : undefined;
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
        !hasMirroredCouplings(rig, mirrorId!, of)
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
          if (canMirrorMesh) solved.set(dirKey(of, axis, sign), { start, end, targets: [] });
          return [];
        }
        if (ballMirrorFlips !== null && fullPartners !== undefined) {
          const flip: -1 | 1 = ballMirrorFlips[axis];
          const prior = solved.get(dirKey(mirrorId!, axis, (sign * flip) as -1 | 1));
          if (
            prior !== undefined &&
            Math.abs(start - flip * prior.start) <= 1e-6 &&
            Math.abs((end - start) - flip * (prior.end - prior.start)) <= 1e-5
          ) {
            if (prior.targets.length === 0) return [];
            const reflected: (IAutoMovieMeshMorphTarget | undefined)[] = prior.targets.map(
              (target, i): IAutoMovieMeshMorphTarget | undefined => {
                const shapeMirrored = reflectHumanShape(target, fullPartners);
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
        const samples: readonly ISample[] = Array.from(
          { length: STEPS },
          (_, i): ISample => {
            const { posed, bones } = place([
              { coordinate, value: start + ((end - start) * (i + 1)) / STEPS },
            ]);
            return { value: valueOf(posed), ...bend(bones, shiftBuffers[i]!) };
          },
        );
        if (samples.every(({ seen }) => !seen)) {
          if (canMirrorMesh) solved.set(dirKey(of, axis, sign), { start, end, targets: [] });
          return [];
        }
        const curves: ReturnType<typeof rampSkinSamples> = rampSkinSamples(
          start,
          samples.map(({ value }) => value),
        );
        const targets: IAutoMovieMeshMorphTarget[] = samples.map(({ shift }, i): IAutoMovieMeshMorphTarget => {
          const moved: number[] = [];
          for (let k: number = 0; k < support.length; ++k) {
            const v: number = support[k]!;
            if (reaches(shift, v, least)) moved.push(v);
          }
          return {
            name: `${of}_swing_${axis}${sign < 0 ? "Low" : "High"}${i + 1}`,
            ...shape(shift, moved),
            weight: {
              factors: [{ coordinate, curve: { points: curves[i]! } }],
            },
          };
        });
        if (canMirrorMesh) solved.set(dirKey(of, axis, sign), { start, end, targets });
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
    bones: readonly IAutoMovieResolvedBone[],
    shift: Float64Array,
  ): Omit<ISample, "value"> {
    shift.fill(0);
    hold(bones, shift);
    const seen: boolean = support.some((v: number): boolean =>
      reaches(shift, v, SEEN),
    );
    if (!seen || !hoistedWideFolds) return { seen, shift };
    for (let i: number = 0; i < movedAll.length; ++i) {
      const o: number = 3 * movedAll[i]!;
      wideScratch[o] = 0;
      wideScratch[o + 1] = 0;
      wideScratch[o + 2] = 0;
    }
    hoistedWideFolds(bones, shift, wideScratch);
    const usual: Float64Array = plain!.offsets(bones);
    for (let i: number = 0; i < movedAll.length; ++i) {
      const o: number = 3 * movedAll[i]!;
      shift[o] = shift[o]! + wideScratch[o]! - usual[o]!;
      shift[o + 1] = shift[o + 1]! + wideScratch[o + 1]! - usual[o + 1]!;
      shift[o + 2] = shift[o + 2]! + wideScratch[o + 2]! - usual[o + 2]!;
    }
    return { seen, shift };
  }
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
  return folds.every((fold) => folds.some((other) => matchFold(fold, other)));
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
 * Hoist invariant rest seam groups, directed fold-patch neighbor CSR, indexed
 * fold swings, and bare skinning/Jacobian evaluators once so per-sample wide
 * fold evaluation runs purely over pose-dependent held coordinates.
 */
function prepareHoistedFoldPatch(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  groups: Int32Array,
  folds: readonly IAutoMovieMeshSkinCorrectives.IFold[],
  movedAll: ArrayLike<number>,
  rest: readonly IAutoMovieResolvedBone[],
  skinInto: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto>,
): (
  posed: readonly IAutoMovieResolvedBone[],
  shift: Float64Array,
  offsets: Float64Array,
) => void {
  const vertexCount: number = positions.length / 3;
  const foldCount: number = folds.length;

  const restIndexByName: ReadonlyMap<string, number> = new Map(
    rest.map((entry, index): readonly [string, number] => [entry.bone, index]),
  );
  const indexedSwings: readonly (readonly IIndexedFoldSwing[])[] = folds.map(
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
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    if (!isMoved[a] && !isMoved[b] && !isMoved[c]) continue;
    near[a] = 1;
    near[b] = 1;
    near[c] = 1;
  }

  // Compact the plain fold's physical groups in patch order. Include every
  // copy of each point, even copies outside the incident faces.
  const index: Int32Array = new Int32Array(vertexCount).fill(-1);
  let groupCount = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const id = groups[v]!;
    if (near[v] && index[id] === -1) index[id] = groupCount++;
  }
  const groupOf: Int32Array = new Int32Array(vertexCount).fill(-1);
  const groupCounts: Int32Array = new Int32Array(groupCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const g: number = index[groups[v]!]!;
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

  // Build deduplicated directed neighbor CSR for fold-neighborhood groups in triangle order.
  const rawCounts: Int32Array = new Int32Array(groupCount);
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    if (!isMoved[a] && !isMoved[b] && !isMoved[c]) continue;
    const ga: number = groupOf[a]!;
    const gb: number = groupOf[b]!;
    const gc: number = groupOf[c]!;
    if (allMovedGroup[ga]) rawCounts[ga] = rawCounts[ga]! + 2;
    if (allMovedGroup[gb]) rawCounts[gb] = rawCounts[gb]! + 2;
    if (allMovedGroup[gc]) rawCounts[gc] = rawCounts[gc]! + 2;
  }
  const rawOffsets: Int32Array = new Int32Array(groupCount + 1);
  for (let g: number = 0; g < groupCount; ++g)
    rawOffsets[g + 1] = rawOffsets[g]! + rawCounts[g]!;
  const rawNeighbors: Int32Array = new Int32Array(rawOffsets[groupCount]!);
  const rawCursor: Int32Array = rawOffsets.slice(0, groupCount);
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    if (!isMoved[a] && !isMoved[b] && !isMoved[c]) continue;
    const ga: number = groupOf[a]!;
    const gb: number = groupOf[b]!;
    const gc: number = groupOf[c]!;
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
  const blendedFull: Float64Array = new Float64Array(positions.length);
  const points: Float64Array = new Float64Array(3 * groupCount);
  const next: Float64Array = new Float64Array(3 * groupCount);
  const matrices: Float64Array = new Float64Array(9 * candidateGroups.length);
  const subsetBuf: Int32Array = new Int32Array(groupCount);
  let stamp: number = 0;

  return (posed, shift, offsets): void => {
    let posedByName: Map<string, IAutoMovieResolvedBone> | null = null;
    const resolveRotation = (
      name: string,
      hintIndex: number,
    ): IAutoMovieQuaternion => {
      const direct: IAutoMovieResolvedBone | undefined = posed[hintIndex];
      if (direct !== undefined && direct.bone === name)
        return direct.worldRotation;
      if (posedByName === null) {
        posedByName = new Map();
        for (let b: number = 0; b < posed.length; ++b) {
          const entry: IAutoMovieResolvedBone = posed[b]!;
          if (!posedByName.has(entry.bone)) posedByName.set(entry.bone, entry);
        }
      }
      const found: IAutoMovieResolvedBone | undefined = posedByName.get(name);
      if (found === undefined)
        throw new Error(`A skin's folds read "${name}", which the pose lacks.`);
      return found.worldRotation;
    };

    let anyGain: boolean = false;
    for (let k: number = 0; k < foldCount; ++k) {
      const fold: IAutoMovieMeshSkinCorrectives.IFold = folds[k]!;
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

    ++stamp;
    let activeCount: number = 0;
    let includedCount: number = 0;
    let mostPasses: number = 0;
    for (let ci: number = 0; ci < candidateGroups.length; ++ci) {
      const g: number = candidateGroups[ci]!;
      if (neighborOffsets[g] === neighborOffsets[g + 1]) continue;
      const v: number = groupRep[g]!;
      const px: number = positions[3 * v]! + shift[3 * v]!;
      const py: number = positions[3 * v + 1]! + shift[3 * v + 1]!;
      const pz: number = positions[3 * v + 2]! + shift[3 * v + 2]!;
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
  };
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

  /** What each vertex moves before the blend, metres. */
  readonly shift: Float64Array;
}
