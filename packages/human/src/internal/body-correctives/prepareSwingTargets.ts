import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometrySkinning,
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

import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { prepareHumanTargetShape } from "../skin-rig/prepareHumanTargetShape";
import { listSwingVertices } from "./listSwingVertices";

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
 * blend alone does.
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
): IAutoMovieMeshMorphTarget[] {
  const { skin, positions, normals, indices } = mesh;
  const balls: readonly (IAutoMovieRigJoint & { readonly motion: IAutoMovieRigJointBall })[] =
    (rig.rig.joints ?? []).filter(
      (joint): joint is IAutoMovieRigJoint & { readonly motion: IAutoMovieRigJointBall } =>
        joint.motion.type === "ball",
    );
  if (balls.length === 0 || !skin?.correctives || !normals || !indices) return [];
  const meshSkin: IAutoMovieMeshSkin = skin;
  const meshIndices: ArrayLike<number> = indices;
  const { poser, rest, place }: IHumanSkinPoser = prepareHumanSkinPoser(rig);
  const hold: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinHold> =
    AutoMovieGeometrySkinning.prepareSkinHold(mesh, lines, rest);
  const folds: readonly IAutoMovieMeshSkinCorrectives.IFold[] = skin.correctives.folds;
  const movedAll: ArrayLike<number> = skin.correctives.moved;
  const hasFolds: boolean = folds.length > 0 && movedAll.length > 0;
  const plain: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined =
    hasFolds ? AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, rest) : undefined;
  const smoothFolds: readonly IAutoMovieMeshSkinCorrectives.IFold[] = folds.map((fold) => ({
    ...fold,
    passes: Math.round(fold.passes * WIDER),
  }));
  const shape: ReturnType<typeof prepareHumanTargetShape> =
    reader ?? prepareHumanTargetShape({ positions, normals, indices });
  const least: number = leastHumanShift(accuracy);
  const support: Int32Array = least > 0
    ? listSwingVertices(meshSkin, movedAll)
    : Int32Array.from({ length: positions.length / 3 }, (_, v): number => v);

  // Hoist invariant rest-bone lookup, fold swings, welded seam groups, directed
  // fold-patch neighbor CSR, and bare skinning/Jacobian evaluators once for the
  // whole preparation so qualifying swing samples never rebuild fold evaluators.
  const bareMesh: IAutoMovieMesh = {
    ...mesh,
    skin: { ...meshSkin, correctives: undefined },
  };
  const hoistedWideFolds: ((
    bones: readonly IAutoMovieResolvedBone[],
    shift: Float64Array,
    wideOut: Float64Array,
  ) => void) | undefined = hasFolds
    ? prepareHoistedFoldPatch(bareMesh, meshIndices, smoothFolds, movedAll, rest)
    : undefined;
  const wideScratch: Float64Array = hasFolds ? new Float64Array(positions.length) : new Float64Array(0);

  return balls.flatMap(({ id: of, motion }) => (["x", "y"] as const).flatMap((axis) => {
    const coordinate: IAutoMovieRigCoordinate = { of, axis };
    const freedom: IAutoMovieRigFreedom = motion[axis];
    const valueOf = poser.valueOf(coordinate)!;
    const start: number = valueOf(poser.rest);
    return ([-1, 1] as const).flatMap((sign): IAutoMovieMeshMorphTarget[] => {
      const end: number = resolveEnd(coordinate, freedom, valueOf, start, sign);
      if (Math.abs(end - start) <= 1e-9) return [];
      const samples: readonly ISample[] = Array.from({ length: STEPS }, (_, i): ISample => {
        const { posed, bones } = place([{ coordinate, value: start + ((end - start) * (i + 1)) / STEPS }]);
        return { value: valueOf(posed), ...bend(bones) };
      });
      if (samples.every(({ seen }) => !seen)) return [];
      return samples.map(({ value, shift }, i): IAutoMovieMeshMorphTarget => {
        const moved: number[] = [];
        for (let k: number = 0; k < support.length; ++k) {
          const v: number = support[k]!;
          if (reaches(shift, v, least)) moved.push(v);
        }
        const points = [
          { source: samples[i - 1]?.value ?? start, output: 0 },
          { source: value, output: 1 },
          ...samples.slice(i + 1, i + 2).map((next) => ({ source: next.value, output: 0 })),
        ];
        return {
          name: `${of}_swing_${axis}${sign < 0 ? "Low" : "High"}${i + 1}`,
          ...shape(shift, moved),
          weight: {
            factors: [{ coordinate, curve: { points: sign < 0 ? points.reverse() : points } }],
          },
        };
      });
    });
  }));

  /**
   * Read the farthest angle admitted along one side of a ball axis directly from
   * `freedom.range`, verifying once against `poser.pose` in case a ball cone or
   * coupled sum narrows the box.
   */
  function resolveEnd(
    coordinate: IAutoMovieRigCoordinate,
    freedom: IAutoMovieRigFreedom,
    valueOf: (posed: ReturnType<IHumanSkinPoser["poser"]["pose"]>) => number,
    start: number,
    sign: -1 | 1,
  ): number {
    const bound: number = freedom.range === null
      ? start + sign * 180
      : sign < 0
        ? Math.max(start - 180, freedom.range.least)
        : Math.min(start + 180, freedom.range.most);
    if ((bound - start) * sign <= 1e-9) return start;
    const admit = (value: number): number =>
      valueOf(poser.pose({ root: null, values: [{ coordinate, value }] }));
    const taken: number = admit(bound);
    if (Math.abs(taken - bound) <= 1e-9) return bound;
    if ((taken - start) * sign > 1e-9 && Math.abs(admit(taken) - taken) <= 1e-9)
      return taken;
    let lo: number = start;
    let hi: number = bound;
    for (let iter: number = 0; iter < 24; ++iter) {
      const mid: number = (lo + hi) / 2;
      if (Math.abs(admit(mid) - mid) <= 1e-9) lo = mid;
      else hi = mid;
    }
    return lo;
  }

  /** What one pose needs beside the blend and the folds that every pose has. */
  function bend(bones: readonly IAutoMovieResolvedBone[]): Omit<ISample, "value"> {
    const shift: Float64Array = new Float64Array(positions.length);
    hold(bones, shift);
    const seen: boolean = support.some((v: number): boolean => reaches(shift, v, SEEN));
    if (!seen || !hoistedWideFolds) return { seen, shift };
    for (let i: number = 0; i < movedAll.length; ++i) {
      const o: number = 3 * movedAll[i]!;
      wideScratch[o] = 0;
      wideScratch[o + 1] = 0;
      wideScratch[o + 2] = 0;
    }
    hoistedWideFolds(bones, shift, wideScratch);
    const usual: Float64Array = plain!(bones);
    for (let i: number = 0; i < movedAll.length; ++i) {
      const o: number = 3 * movedAll[i]!;
      shift[o] = shift[o]! + wideScratch[o]! - usual[o]!;
      shift[o + 1] = shift[o + 1]! + wideScratch[o + 1]! - usual[o + 1]!;
      shift[o + 2] = shift[o + 2]! + wideScratch[o + 2]! - usual[o + 2]!;
    }
    return { seen, shift };
  }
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
  bareMesh: IAutoMovieMesh,
  indices: ArrayLike<number>,
  folds: readonly IAutoMovieMeshSkinCorrectives.IFold[],
  movedAll: ArrayLike<number>,
  rest: readonly IAutoMovieResolvedBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  shift: Float64Array,
  offsets: Float64Array,
) => void {
  const positions: ArrayLike<number> = bareMesh.positions;
  const vertexCount: number = positions.length / 3;
  const foldCount: number = folds.length;

  const restIndexByName: ReadonlyMap<string, number> = new Map(
    rest.map((entry, index): readonly [string, number] => [entry.bone, index]),
  );
  const indexedSwings: readonly (readonly IIndexedFoldSwing[])[] = folds.map(
    ({ swings }: IAutoMovieMeshSkinCorrectives.IFold): readonly IIndexedFoldSwing[] =>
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

  // Weld rest vertices at identical positions across the fold neighborhood.
  const spots: number[] = [];
  const last: Map<number, number> = new Map();
  const before: number[] = [];
  const findSpot = (v: number): number => {
    const px: number = positions[3 * v]!;
    const py: number = positions[3 * v + 1]!;
    const pz: number = positions[3 * v + 2]!;
    const sum: number = px + Math.E * py + Math.PI * pz;
    for (
      let at: number | undefined = last.get(sum);
      at !== undefined && at !== -1;
      at = before[at]
    ) {
      const one: number = spots[at]!;
      if (
        positions[3 * one] === px &&
        positions[3 * one + 1] === py &&
        positions[3 * one + 2] === pz
      )
        return at;
    }
    return -1;
  };
  for (let v: number = 0; v < vertexCount; ++v) {
    if (!near[v] || findSpot(v) >= 0) continue;
    const sum: number =
      positions[3 * v]! + Math.E * positions[3 * v + 1]! + Math.PI * positions[3 * v + 2]!;
    before.push(last.get(sum) ?? -1);
    last.set(sum, spots.push(v) - 1);
  }
  const groupCount: number = spots.length;
  const groupOf: Int32Array = new Int32Array(vertexCount).fill(-1);
  const groupCounts: Int32Array = new Int32Array(groupCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const g: number = findSpot(v);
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

  // Candidate fold groups: every copy at the welded rest position belongs to `movedAll`.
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

  // Hoist bare skinning evaluator and 3x3 Jacobian evaluator once for the mesh.
  const skinInto = AutoMovieGeometrySkinning.prepareSkinMeshInto(bareMesh, rest);
  const jacobians = AutoMovieGeometrySkinning.prepareSkinJacobians(bareMesh, rest);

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
  const activeRepsBuf: Int32Array = new Int32Array(candidateGroups.length);
  const subsetBuf: Int32Array = new Int32Array(groupCount);
  let stamp: number = 0;

  return (posed, shift, offsets): void => {
    let posedByName: Map<string, IAutoMovieResolvedBone> | null = null;
    const resolveRotation = (name: string, hintIndex: number): IAutoMovieQuaternion => {
      const direct: IAutoMovieResolvedBone | undefined = posed[hintIndex];
      if (direct !== undefined && direct.bone === name) return direct.worldRotation;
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
        const bendVal: number = foldBendOf(now, entry.restDirection, entry.swing.toward);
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
      activeRepsBuf[activeCount] = v;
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
    const activeReps: Int32Array = activeRepsBuf.subarray(0, activeCount);
    skinInto(posed, blendedFull, undefined, subset, shift);
    jacobians(posed, activeReps, matrices);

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
        restoreFoldOffset(matrices, 9 * a, dx, dy, dz, offsets, 3 * groupVertices[p]!);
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
  const along: number = now.x * restDir.x + now.y * restDir.y + now.z * restDir.z;
  const x: number = now.x - along * restDir.x;
  const y: number = now.y - along * restDir.y;
  const z: number = now.z - along * restDir.z;
  const across: number = AutoMovieGeometryMath.hypot(x, y, z);
  return across === 0
    ? 0
    : (angle * Math.max(0, x * toward.x + y * toward.y + z * toward.z)) / across;
}

/** Damped 3x3 inverse matching `restoreSkinOffset` (Nakamura and Hanafusa 1986). */
function restoreFoldOffset(
  matrices: Float64Array,
  m: number,
  x: number,
  y: number,
  z: number,
  offsets: Float64Array,
  to: number,
): void {
  if (x === 0 && y === 0 && z === 0) return;
  const a: number = matrices[m]!;
  const b: number = matrices[m + 1]!;
  const c: number = matrices[m + 2]!;
  const d: number = matrices[m + 3]!;
  const e: number = matrices[m + 4]!;
  const f: number = matrices[m + 5]!;
  const g: number = matrices[m + 6]!;
  const h: number = matrices[m + 7]!;
  const i: number = matrices[m + 8]!;
  const volume: number =
    a * (e * i - f * h) + b * (f * g - d * i) + c * (d * h - e * g);
  const x2: number = a * a + b * b + c * c;
  const y2: number = d * d + e * e + f * f;
  const z2: number = g * g + h * h + i * i;
  const xy: number = a * d + b * e + c * f;
  const xz: number = a * g + b * h + c * i;
  const yz: number = d * g + e * h + f * i;
  const square: number = leastSingularSquare(
    x2 + y2 + z2,
    x2 * y2 - xy * xy + x2 * z2 - xz * xz + y2 * z2 - yz * yz,
    volume * volume,
  );
  const share: number = Math.min(1, RESTORE_MOST * Math.sqrt(square));
  const damping: number = (share <= 0.5 ? 0.25 : share * (1 - share)) / (RESTORE_MOST * RESTORE_MOST);
  const xx: number = x2 + damping;
  const yy: number = y2 + damping;
  const zz: number = z2 + damping;
  const p: number = yy * zz - yz * yz;
  const q: number = xz * yz - xy * zz;
  const r: number = xy * yz - xz * yy;
  const scale: number = 1 / (xx * p + xy * q + xz * r);
  const s: number = xy * xz - xx * yz;
  const u: number = scale * (p * x + q * y + r * z);
  const v: number = scale * (q * x + (xx * zz - xz * xz) * y + s * z);
  const w: number = scale * (r * x + s * y + (xx * yy - xy * xy) * z);
  offsets[to] = offsets[to]! + a * u + d * v + g * w;
  offsets[to + 1] = offsets[to + 1]! + b * u + e * v + h * w;
  offsets[to + 2] = offsets[to + 2]! + c * u + f * v + i * w;
}

function leastSingularSquare(sum: number, pairs: number, product: number): number {
  let root: number = 0;
  while (root * RESTORE_MOST * RESTORE_MOST < 1) {
    const value: number = product - root * (pairs - root * (sum - root));
    const slope: number = pairs - root * (2 * sum - 3 * root);
    if (!(value > 0 && slope > 0)) return root;
    const nextRoot: number = root + value / slope;
    if (nextRoot - root <= 1e-12 * nextRoot) return nextRoot;
    root = nextRoot;
  }
  return root;
}

const RESTORE_MOST: number = 16;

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
