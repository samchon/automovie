import { AutoMovieEngineFilmGlareKernels } from "../../render/AutoMovieEngineFilmGlareKernels";
import { renderDepthTexelBytes } from "./renderDepthTexelBytes";
import { renderHalfFloatTexelBytes } from "./renderHalfFloatTexelBytes";

/**
 * The GPU targets one film response stage allocates at a `width × height` pixel
 * raster, as render's `allocateFilmTargets` makes them.
 *
 * The linear half-float target and its depth texture at the raster; the glare
 * pyramid, one half-float level per halving down to the deepest kernel's level
 * `max(0, ⌊log₂(σ × height / 2)⌋)`, each side rounded up; and two half-float
 * blur targets per kernel at its level. The stage makes all of them whether or
 * not glare is asked for. Each target and the depth texture is one texture
 * allocation. The film's beauty stage and every surface feed drawn through the
 * film's optics hold one such stage each.
 * Parameter width: Raster width in pixels, positive.
 * Parameter height: Raster height in pixels, positive.
 * Returns: The stage's allocations and their bytes.
 */
export function measureFilmResponseTargets(
  width: number,
  height: number,
): IMeasureFilmResponseTargetsResult {
  function levelSize(at: number): number {
    return (
      Math.max(1, Math.ceil(width / 2 ** at)) *
      Math.max(1, Math.ceil(height / 2 ** at))
    );
  }
  const levels: number[] = AutoMovieEngineFilmGlareKernels.map(
    (kernel: { sigma: number }): number =>
      Math.max(0, Math.floor(Math.log2((kernel.sigma * height) / 2))),
  );
  const deepest: number = Math.max(...levels);
  let pyramid: number = 0;
  for (let at: number = 1; at <= deepest; ++at) pyramid += levelSize(at) * renderHalfFloatTexelBytes;
  const kernels: number = levels.reduce(
    (sum: number, at: number): number => sum + 2 * levelSize(at) * renderHalfFloatTexelBytes,
    0,
  );
  return {
    targets: 2 + deepest + 2 * levels.length,
    bytes: width * height * (renderHalfFloatTexelBytes + renderDepthTexelBytes) + pyramid + kernels,
  };
}


interface IMeasureFilmResponseTargetsResult {
  /**
   * Texture allocations the stage holds.
   */
  targets: number;

  /**
   * Bytes those allocations hold.
   */
  bytes: number;
}
