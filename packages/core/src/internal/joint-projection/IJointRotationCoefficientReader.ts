import type { IAutoMoviePrepareJointRotationCoefficientDots } from "@automovie/interface";

/**
 * Coefficient reader extended with a direct scalar bilinear matrix writer.
 */
export interface IJointRotationCoefficientReader
  extends IAutoMoviePrepareJointRotationCoefficientDots.IReader {
  /**
   * Write `[dot(C0, l), dot(C2, l), dot(C1, l), dot(C3, l)]` into `out[0..3]`
   * for the reference pose's null-axis variant without closures or allocations.
   */
  fillMatrix(
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
    lx: number,
    ly: number,
    lz: number,
    lw: number,
    out: Float64Array,
  ): void;
}
