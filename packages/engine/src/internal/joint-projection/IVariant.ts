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
   * The swivel roots under C1 dot C2, equal to minus C0 dot C3 for this product
   * family.
   */
  roots: (
    a: readonly [number, number, number, number],
    b: readonly [number, number, number, number],
  ) => readonly number[] | "all" | null;
}
