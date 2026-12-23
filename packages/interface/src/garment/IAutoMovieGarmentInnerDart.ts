import type { IAutoMovieGarmentLeg } from "./IAutoMovieGarmentLeg";

/** A dart inside a panel, pointed at both ends, such as one at the waist of a dress. */
export interface IAutoMovieGarmentInnerDart {
  /** @minLength 1 */
  readonly id: string;

  /** The two sides, both from the first tip to the second. The cloth between them is cut out. */
  readonly legs: readonly [IAutoMovieGarmentLeg, IAutoMovieGarmentLeg];
}
