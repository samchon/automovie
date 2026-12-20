import { AutoMoviePhysicsCounterRandomOperations } from "@automovie/physics";
import type { IAutoMovieFluidState } from "@automovie/interface";

const hashFnv1a32Float64 = AutoMoviePhysicsCounterRandomOperations.hashFnv1a32Float64;

/**
 * A 32-bit FNV-1a digest, as eight lowercase hex digits, of the little-endian
 * binary64 bytes of step, depths, x and z face velocities, then the volume,
 * source, drain and outflow ledgers.
 */
export function fluidStateDigest(state: IAutoMovieFluidState): string {
  return hashFnv1a32Float64([
    [state.step],
    state.depth,
    state.velocityX,
    state.velocityZ,
    [
      state.volume,
      state.sourceVolume,
      state.drainVolume,
      state.outflowVolume,
    ],
  ]);
}
