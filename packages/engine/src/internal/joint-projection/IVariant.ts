import type { IAutoMoviePrepareJointRotationCoefficientDots } from "@automovie/interface";

/*
 * One source-fixed coefficient basis and its structured Gram cross term.
 */
export interface IVariant {
  /**
   * Four original coefficient dot readers in mask order.
   */
  dots: readonly IAutoMoviePrepareJointRotationCoefficientDots.IDot[];

  /**
   * Flat 4x4 quaternion components [c0x..c0w, c1x..c1w, c2x..c2w, c3x..c3w]
   * for zero-allocation scalar dots.
   */
  coeffs: Float64Array;

  /**
   * Single-nonzero component index (0..3) per coefficient, or -1 for full dot.
   */
  single: Int8Array;

  /**
   * The swivel roots under C1 dot C2, equal to minus C0 dot C3 for this product
   * family.
   */
  roots: (
    a: readonly [number, number, number, number],
    b: readonly [number, number, number, number],
  ) => readonly number[] | "all" | null;
}
