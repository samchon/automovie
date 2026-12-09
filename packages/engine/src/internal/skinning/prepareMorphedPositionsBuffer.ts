import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

/**
 * Prepare a zero-allocation morph-target evaluator backed by a reused
 * `Float64Array` scratch buffer.
 */
export function prepareMorphedPositionsBuffer(
  mesh: IAutoMovieMesh,
): (
  morphWeights: readonly (number | undefined)[] | undefined,
) => Float64Array {
  const rest: Float64Array = Float64Array.from(mesh.positions);
  const targets: readonly Float64Array[] = (mesh.targets ?? []).map(
    (target: IAutoMovieMeshMorphTarget): Float64Array =>
      Float64Array.from(target.positions),
  );
  const scratch: Float64Array = new Float64Array(rest.length);
  return (
    morphWeights: readonly (number | undefined)[] | undefined,
  ): Float64Array => {
    if (morphWeights === undefined || targets.length === 0) return rest;
    let active: boolean = false;
    for (let t: number = 0; t < targets.length; ++t) {
      if ((morphWeights[t] ?? 0) !== 0) {
        active = true;
        break;
      }
    }
    if (!active) return rest;
    scratch.set(rest);
    for (let t: number = 0; t < targets.length; ++t) {
      const weight: number = morphWeights[t] ?? 0;
      if (weight === 0) continue;
      const deltas: Float64Array = targets[t]!;
      for (let i: number = 0; i < scratch.length; ++i)
        scratch[i] = scratch[i]! + weight * deltas[i]!;
    }
    return scratch;
  };
}
