import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
  IAutoMovieRigCoordinate,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";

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
 * @returns The shapes, none for a side to which no point leaves its bones by more than `SEEN`.
 */
export function prepareSwingTargets(
  mesh: IAutoMovieMesh,
  rig: IAutoMovieSkinRig,
  lines: readonly AutoMovieGeometrySkinning.ISkinBone[],
  accuracy: number,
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
  const shape: ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape> =
    AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({ positions, normals, indices });
  const least: number = leastHumanShift(accuracy);

  // Pre-index fold-adjacent triangles and rest seam duplicates once so active
  // swing samples run `prepareSkinOffsets` on only the local moved fold patch
  // instead of rebuilding over the entire body mesh on every sample.
  const vertexCount: number = positions.length / 3;
  const stride: number = skin.influences ?? 4;
  const restByBone: ReadonlyMap<string, IAutoMovieResolvedBone> = new Map(
    rest.map((bone): [string, IAutoMovieResolvedBone] => [bone.bone, bone]),
  );
  const movedTris: Map<number, number[]> = new Map();
  const seamGroup: Map<number, readonly number[]> = new Map();
  if (hasFolds) {
    const isMoved: Uint8Array = new Uint8Array(vertexCount);
    for (let i: number = 0; i < movedAll.length; ++i) {
      const v: number = movedAll[i]!;
      isMoved[v] = 1;
      movedTris.set(v, []);
    }
    const nearFold: Uint8Array = new Uint8Array(vertexCount);
    for (let t: number = 0; t < indices.length; t += 3) {
      const a: number = indices[t]!;
      const b: number = indices[t + 1]!;
      const c: number = indices[t + 2]!;
      if (!isMoved[a] && !isMoved[b] && !isMoved[c]) continue;
      if (isMoved[a]) movedTris.get(a)!.push(t);
      if (isMoved[b]) movedTris.get(b)!.push(t);
      if (isMoved[c]) movedTris.get(c)!.push(t);
      nearFold[a] = 1;
      nearFold[b] = 1;
      nearFold[c] = 1;
    }
    const buckets: Map<number, number[][]> = new Map();
    const keyOf = (v: number): number =>
      positions[3 * v]! + Math.E * positions[3 * v + 1]! + Math.PI * positions[3 * v + 2]!;
    for (let v: number = 0; v < vertexCount; ++v) {
      if (!nearFold[v]) continue;
      const key: number = keyOf(v);
      let list: number[][] | undefined = buckets.get(key);
      if (list === undefined) {
        list = [];
        buckets.set(key, list);
      }
      const match: number[] | undefined = list.find(([first]) =>
        positions[3 * first!] === positions[3 * v] &&
        positions[3 * first! + 1] === positions[3 * v + 1] &&
        positions[3 * first! + 2] === positions[3 * v + 2],
      );
      if (match !== undefined) match.push(v);
      else list.push([v]);
    }
    for (let v: number = 0; v < vertexCount; ++v) {
      if (nearFold[v]) continue;
      const list: number[][] | undefined = buckets.get(keyOf(v));
      if (list === undefined) continue;
      const match: number[] | undefined = list.find(([first]) =>
        positions[3 * first!] === positions[3 * v] &&
        positions[3 * first! + 1] === positions[3 * v + 1] &&
        positions[3 * first! + 2] === positions[3 * v + 2],
      );
      if (match !== undefined) match.push(v);
    }
    for (const list of buckets.values()) {
      for (const group of list) {
        if (group.length > 1)
          for (const v of group) seamGroup.set(v, group);
      }
    }
  }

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
      if (samples.every(({ most }) => most < SEEN)) return [];
      return samples.map(({ value, shift }, i): IAutoMovieMeshMorphTarget => {
        const moved: number[] = [];
        for (let v: number = 0; v < shift.length / 3; ++v)
          if (Math.hypot(shift[3 * v]!, shift[3 * v + 1]!, shift[3 * v + 2]!) >= least) moved.push(v);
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
    let most: number = 0;
    for (let i: number = 0; i < shift.length; i += 3)
      most = Math.max(most, Math.hypot(shift[i]!, shift[i + 1]!, shift[i + 2]!));
    if (most < SEEN || !hasFolds) return { most, shift };
    const turnedBones: Set<string> = new Set();
    for (const posed of bones) {
      const base: IAutoMovieResolvedBone | undefined = restByBone.get(posed.bone);
      if (base === undefined) continue;
      const a = base.worldRotation;
      const b = posed.worldRotation;
      const dot: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
      if (1 - Math.abs(dot) > 1e-12) turnedBones.add(posed.bone);
    }
    const activeFolds: IAutoMovieMeshSkinCorrectives.IFold[] = smoothFolds.filter(({ swings }) =>
      swings.some(({ bone, parent }) => turnedBones.has(bone) || turnedBones.has(parent)),
    );
    if (activeFolds.length === 0) return { most, shift };
    const subMovedSource: number[] = [];
    for (let i: number = 0; i < movedAll.length; ++i) {
      const v: number = movedAll[i]!;
      const x: number = positions[3 * v]!;
      const y: number = positions[3 * v + 1]!;
      const z: number = positions[3 * v + 2]!;
      const inside: boolean = activeFolds.some(({ center, radius }) =>
        Math.abs(x - center.x) < radius.x + most &&
        Math.abs(y - center.y) < radius.y + most &&
        Math.abs(z - center.z) < radius.z + most,
      );
      if (inside) subMovedSource.push(v);
    }
    if (subMovedSource.length === 0) return { most, shift };
    const subTriSet: Set<number> = new Set();
    for (const v of subMovedSource) {
      for (const t of movedTris.get(v)!) subTriSet.add(t);
    }
    const localOf: Map<number, number> = new Map();
    const subVerts: number[] = [];
    const addVert = (v: number): number => {
      let local: number | undefined = localOf.get(v);
      if (local === undefined) {
        local = subVerts.length;
        localOf.set(v, local);
        subVerts.push(v);
        const group: readonly number[] | undefined = seamGroup.get(v);
        if (group !== undefined) {
          for (const copy of group) {
            if (!localOf.has(copy)) {
              localOf.set(copy, subVerts.length);
              subVerts.push(copy);
            }
          }
        }
      }
      return local;
    };
    const subMoved: Uint32Array = new Uint32Array(subMovedSource.length);
    for (let i: number = 0; i < subMovedSource.length; ++i)
      subMoved[i] = addVert(subMovedSource[i]!);
    const subIndices: Uint32Array = new Uint32Array(3 * subTriSet.size);
    let triWrite: number = 0;
    for (const t of subTriSet) {
      subIndices[triWrite++] = addVert(meshIndices[t]!);
      subIndices[triWrite++] = addVert(meshIndices[t + 1]!);
      subIndices[triWrite++] = addVert(meshIndices[t + 2]!);
    }
    const subHeld: number[] = new Array<number>(3 * subVerts.length);
    const subBoneIndices: Uint16Array = new Uint16Array(stride * subVerts.length);
    const subWeights: number[] = new Array<number>(stride * subVerts.length);
    for (let s: number = 0; s < subVerts.length; ++s) {
      const v: number = subVerts[s]!;
      const pOff: number = 3 * v;
      const sOff: number = 3 * s;
      subHeld[sOff] = positions[pOff]! + shift[pOff]!;
      subHeld[sOff + 1] = positions[pOff + 1]! + shift[pOff + 1]!;
      subHeld[sOff + 2] = positions[pOff + 2]! + shift[pOff + 2]!;
      const wFrom: number = stride * v;
      const wTo: number = stride * s;
      for (let k: number = 0; k < stride; ++k) {
        subBoneIndices[wTo + k] = meshSkin.boneIndices[wFrom + k]!;
        subWeights[wTo + k] = meshSkin.weights[wFrom + k]!;
      }
    }
    const subSkin: IAutoMovieMeshSkin = {
      ...meshSkin,
      boneIndices: subBoneIndices,
      weights: subWeights,
      correctives: { moved: subMoved, folds: activeFolds },
    };
    const wide: Float64Array = AutoMovieGeometrySkinning.prepareSkinOffsets(
      { positions: subHeld, normals: null, uvs: null, indices: subIndices, skin: subSkin },
      rest,
    )(bones);
    const usual: Float64Array = plain!(bones);
    for (let s: number = 0; s < subVerts.length; ++s) {
      const v: number = subVerts[s]!;
      const pOff: number = 3 * v;
      const sOff: number = 3 * s;
      shift[pOff] = shift[pOff]! + wide[sOff]! - usual[pOff]!;
      shift[pOff + 1] = shift[pOff + 1]! + wide[sOff + 1]! - usual[pOff + 1]!;
      shift[pOff + 2] = shift[pOff + 2]! + wide[sOff + 2]! - usual[pOff + 2]!;
    }
    return { most, shift };
  }
}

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

  /** Greatest way back to the bones, metres. */
  readonly most: number;

  /** What each vertex moves before the blend, metres. */
  readonly shift: Float64Array;
}
