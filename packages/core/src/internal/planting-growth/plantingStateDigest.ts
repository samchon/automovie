import { AutoMoviePhysicsCounterRandomOperations } from "@automovie/physics";
import type { IAutoMoviePlantingState } from "@automovie/interface";

const hashFnv1a32Float64 = AutoMoviePhysicsCounterRandomOperations.hashFnv1a32Float64;

/**
 * Produce a 32-bit FNV-1a diagnostic of selected branch and leaf geometry
 * encoded as little-endian float64 bytes.
 */
export function plantingStateDigest(state: IAutoMoviePlantingState): string {
  const values: number[] = [
    state.stage,
    state.branches.length,
    state.leaves.length,
  ];
  for (const branch of state.branches)
    values.push(
      branch.level,
      branch.start.x,
      branch.start.y,
      branch.start.z,
      branch.end.x,
      branch.end.y,
      branch.end.z,
      branch.radiusStart,
      branch.radiusEnd,
      branch.pruned ? 1 : 0,
    );
  for (const leaf of state.leaves)
    values.push(
      leaf.translation.x,
      leaf.translation.y,
      leaf.translation.z,
      leaf.rotation.x,
      leaf.rotation.y,
      leaf.rotation.z,
      leaf.rotation.w,
      leaf.scale.x,
      leaf.scale.y,
      leaf.scale.z,
    );
  return hashFnv1a32Float64([values]);
}
