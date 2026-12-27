import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanMouthTargetInput } from "./IHumanMouthTargetInput";
import type { IHumanSkinPoser } from "./IHumanSkinPoser";
import { prepareHumanSkinTurnBack } from "./prepareHumanSkinTurnBack";

/**
 * Prepare the skin of a head whose jaw alone turns, for shapes that are read in
 * the pose and stored before the skin's turn.
 *
 * Distinct flexions share immutable bone placements, folded offsets, and
 * inverse skinning Jacobians across repeated expressions. Callers that pass a
 * vertex `subset` skin only those vertices (and expand the exact 2-ring normal
 * fan via `ensure` before shading), avoiding full-mesh skinning on lip probes
 * and localized mouth correctives.
 *
 * @param input The bound skin without targets, its rig, and the vertices whose turn can be asked
 *   back.
 */
export function prepareHumanJawPose(input: {
  mesh: IAutoMovieMesh;
  rig: IHumanSkinPoser;
  vertices: Iterable<number>;
}): NonNullable<IHumanMouthTargetInput["jaw"]>["pose"] {
  const { mesh, rig: { rest, place } }: typeof input = input;
  const vertices: number[] = [...new Set(input.vertices)];
  const turnBack: ReturnType<typeof prepareHumanSkinTurnBack> =
    prepareHumanSkinTurnBack(mesh, rest);
  // Prepare skinning weights and joint transforms once; pre-skinning morph
  // deltas are accumulated into `combined` and passed as pre-skinning offsets.
  const skinInto: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
    AutoMovieGeometrySkinning.prepareSkinMeshInto(
      { ...mesh, targets: undefined },
      rest,
    );
  // The pose alone decides these offsets, whatever targets the skin carries.
  const offsets: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined =
    mesh.skin?.correctives === undefined
      ? undefined
      : AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, rest);
  const size: number = mesh.positions.length;
  const vertexCount: number = size / 3;
  const combined: Float64Array = new Float64Array(size);
  const workspaceSkin: Float64Array = new Float64Array(size);
  const accumStamp: Int32Array = new Int32Array(vertexCount);
  const skinnedStamp: Int32Array = new Int32Array(vertexCount);
  const singleVertex: Int32Array = new Int32Array(1);
  let accumTick: number = 0;
  let callTick: number = 0;

  // Build vertex-to-triangle CSR once when indices are present so `ensure(moved)`
  // expands the exact 2-ring normal fan without scanning the mesh per corrective.
  const meshIndices: ArrayLike<number> | null = mesh.indices;
  let triStart: Int32Array | undefined;
  let triFan: Int32Array | undefined;
  let ring1Mark: Int32Array | undefined;
  let ring2Mark: Int32Array | undefined;
  let ringTick: number = 0;
  if (meshIndices !== null && meshIndices.length > 0) {
    const start: Int32Array = new Int32Array(vertexCount + 1);
    for (let k: number = 0; k < meshIndices.length; ++k)
      ++start[meshIndices[k]! + 1]!;
    for (let v: number = 0; v < vertexCount; ++v) start[v + 1]! += start[v]!;
    const write: Int32Array = start.slice(0, vertexCount);
    const fan: Int32Array = new Int32Array(meshIndices.length);
    for (let k: number = 0; k < meshIndices.length; ++k) {
      const v: number = meshIndices[k]!;
      const slot: number = write[v]!;
      write[v] = slot + 1;
      fan[slot] = Math.floor(k / 3);
    }
    triStart = start;
    triFan = fan;
    ring1Mark = new Int32Array(vertexCount);
    ring2Mark = new Int32Array(vertexCount);
  }

  interface IFlexionState {
    readonly bones: readonly IAutoMovieResolvedBone[];
    readonly base: Float64Array | undefined;
    turnBack?: (v: number, shift: readonly number[], out: number[]) => void;
  }
  const states: Map<number | string, IFlexionState> = new Map();

  function stateFor(flexion: number): IFlexionState {
    const key: number | string = Object.is(flexion, -0) ? "-0" : flexion;
    const existing: IFlexionState | undefined = states.get(key);
    if (existing !== undefined) return existing;
    const bones: readonly IAutoMovieResolvedBone[] = place([
      { coordinate: { of: "jaw", axis: "flexion" }, value: flexion },
    ]).bones;
    const base: Float64Array | undefined =
      offsets === undefined ? undefined : offsets(bones).slice();
    const created: IFlexionState = { bones, base };
    states.set(key, created);
    return created;
  }

  function skinSubset(
    state: IFlexionState,
    activeTargets: readonly (readonly [IAutoMovieMeshMorphTarget, number])[],
    list: Int32Array,
    out: Float64Array,
  ): void {
    if (list.length === 0) return;
    if (activeTargets.length === 0) {
      skinInto(state.bones, out, undefined, list, state.base);
      return;
    }
    ++accumTick;
    const unique: number[] = [];
    const base: Float64Array | undefined = state.base;
    for (let i: number = 0; i < list.length; ++i) {
      const v: number = list[i]!;
      if (accumStamp[v] === accumTick) continue;
      accumStamp[v] = accumTick;
      unique.push(v);
      const o: number = 3 * v;
      if (base !== undefined) {
        combined[o] = base[o]!;
        combined[o + 1] = base[o + 1]!;
        combined[o + 2] = base[o + 2]!;
      } else {
        combined[o] = 0;
        combined[o + 1] = 0;
        combined[o + 2] = 0;
      }
    }
    for (let i: number = 0; i < activeTargets.length; ++i) {
      const [target, weight] = activeTargets[i]!;
      if (weight === 0) continue;
      const delta: ArrayLike<number> = target.positions;
      if (target.indices !== null && target.indices !== undefined) {
        const rows: ArrayLike<number> = target.indices;
        for (let row: number = 0; row < rows.length; ++row) {
          const v: number = rows[row]!;
          if (accumStamp[v] !== accumTick) continue;
          const vOff: number = 3 * v;
          const rOff: number = 3 * row;
          combined[vOff] = combined[vOff]! + weight * delta[rOff]!;
          combined[vOff + 1] = combined[vOff + 1]! + weight * delta[rOff + 1]!;
          combined[vOff + 2] = combined[vOff + 2]! + weight * delta[rOff + 2]!;
        }
      } else {
        for (let u: number = 0; u < unique.length; ++u) {
          const vOff: number = 3 * unique[u]!;
          if (vOff + 2 < delta.length) {
            combined[vOff] = combined[vOff]! + weight * delta[vOff]!;
            combined[vOff +
              1] =
              combined[vOff +
              1]! + weight * delta[vOff +
              1]!;
            combined[vOff +
              2] =
              combined[vOff +
              2]! + weight * delta[vOff +
              2]!;
          } else {
            for (let k: number = 0; k < 3 && vOff + k < delta.length; ++k)
              combined[vOff +
                k] =
                combined[vOff +
                k]! + weight * delta[vOff +
                k]!;
          }
        }
      }
    }
    skinInto(state.bones, out, undefined, list, combined);
  }

  return (
    flexion: number,
    targets: readonly (readonly [IAutoMovieMeshMorphTarget, number])[],
    subset?: Int32Array,
  ) => {
    const state: IFlexionState = stateFor(flexion);
    const lazyTurnBack = (
      v: number,
      shift: readonly number[],
      out: number[],
    ): void => {
      if (state.turnBack === undefined)
        state.turnBack = turnBack(state.bones, vertices);
      state.turnBack(v, shift, out);
    };

    if (subset === undefined) {
      const base: Float64Array | undefined = state.base;
      let preOffsets: Float64Array | undefined = base;
      if (targets.length > 0) {
        if (base !== undefined) combined.set(base);
        else combined.fill(0);
        for (let i: number = 0; i < targets.length; ++i) {
          const [target, weight] = targets[i]!;
          if (weight === 0) continue;
          const delta: ArrayLike<number> = target.positions;
          if (target.indices !== null && target.indices !== undefined) {
            const rows: ArrayLike<number> = target.indices;
            for (let row: number = 0; row < rows.length; ++row) {
              const vOff: number = 3 * rows[row]!;
              const rOff: number = 3 * row;
              combined[vOff] = combined[vOff]! + weight * delta[rOff]!;
              combined[vOff +
                1] =
                combined[vOff +
                1]! + weight * delta[rOff +
                1]!;
              combined[vOff +
                2] =
                combined[vOff +
                2]! + weight * delta[rOff +
                2]!;
            }
          } else {
            for (let k: number = 0; k < delta.length; ++k)
              combined[k] = combined[k]! + weight * delta[k]!;
          }
        }
        preOffsets = combined;
      }
      const fullSkin: Float64Array = skinInto(
        state.bones,
        new Float64Array(size),
        undefined,
        undefined,
        preOffsets,
      );
      return {
        skin: fullSkin,
        turnBack: lazyTurnBack,
        at: (v: number, out: number[]): void => {
          const o: number = 3 * v;
          out[0] = fullSkin[o]!;
          out[1] = fullSkin[o + 1]!;
          out[2] = fullSkin[o + 2]!;
        },
      };
    }

    const activeTargets: readonly (readonly [IAutoMovieMeshMorphTarget, number])[] =
      targets.slice();
    const myTick: number = ++callTick;
    skinSubset(state, activeTargets, subset, workspaceSkin);
    for (let i: number = 0; i < subset.length; ++i)
      skinnedStamp[subset[i]!] = myTick;

    const ensure = (moved: Iterable<number>): void => {
      if (
        meshIndices === null ||
        triStart === undefined ||
        triFan === undefined ||
        ring1Mark === undefined ||
        ring2Mark === undefined
      )
        return;
      const tick: number = ++ringTick;
      const ring1: number[] = [];
      for (const m of moved) {
        const begin: number = triStart[m]!;
        const end: number = triStart[m + 1]!;
        for (let q: number = begin; q < end; ++q) {
          const baseIdx: number = 3 * triFan[q]!;
          for (let k: number = 0; k < 3; ++k) {
            const v: number = meshIndices[baseIdx + k]!;
            if (ring1Mark[v] === tick) continue;
            ring1Mark[v] = tick;
            ring1.push(v);
          }
        }
      }
      const missing: number[] = [];
      for (let i: number = 0; i < ring1.length; ++i) {
        const v: number = ring1[i]!;
        const begin: number = triStart[v]!;
        const end: number = triStart[v + 1]!;
        for (let q: number = begin; q < end; ++q) {
          const baseIdx: number = 3 * triFan[q]!;
          for (let k: number = 0; k < 3; ++k) {
            const w: number = meshIndices[baseIdx + k]!;
            if (skinnedStamp[w] === myTick || ring2Mark[w] === tick) continue;
            ring2Mark[w] = tick;
            missing.push(w);
          }
        }
      }
      if (missing.length === 0) return;
      const missingSubset: Int32Array = Int32Array.from(missing);
      skinSubset(state, activeTargets, missingSubset, workspaceSkin);
      for (let i: number = 0; i < missingSubset.length; ++i)
        skinnedStamp[missingSubset[i]!] = myTick;
    };

    const at = (v: number, out: number[]): void => {
      if (skinnedStamp[v] !== myTick) {
        singleVertex[0] = v;
        skinSubset(state, activeTargets, singleVertex, workspaceSkin);
        skinnedStamp[v] = myTick;
      }
      const o: number = 3 * v;
      out[0] = workspaceSkin[o]!;
      out[1] = workspaceSkin[o + 1]!;
      out[2] = workspaceSkin[o + 2]!;
    };

    return {
      skin: workspaceSkin,
      turnBack: lazyTurnBack,
      ensure,
      at,
    };
  };
}
