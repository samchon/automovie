import type { IHumanPortBandDiagnostics } from "./IHumanPortBandDiagnostics";

/**
 * Prepared smooth Hermite port-band and relief-boundary displacement blender
 * for master vertices not directly served by Mode A (#5154).
 */
export interface IHumanPortBandBlend {
  /** Number of uncovered vertices bridged by smooth boundary interpolation. */
  readonly bridgedCount: number;

  /**
   * Populate uncovered vertices in `positions` from the displacements of the
   * covered Mode-A vertices (`positions[u] - masterPositions[u]`), leaving
   * covered vertices untouched and producing bit-identical master positions
   * whenever every covered displacement is zero.
   */
  blend(
    positions: Float64Array,
    masterPositions: ArrayLike<number>,
    diagnostics?: IHumanPortBandDiagnostics,
  ): void;
}
