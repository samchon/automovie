import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedRootRangeRange } from "./IQuadrupedRootRangeRange";

/**
 * The intersection and the limbs setting its two bounds.
 */
export interface IQuadrupedRootRangeBound extends IQuadrupedRootRangeRange {
  /**
   * The limb setting the lower bound; absent when the body floor does.
   */
  lowest?: AutoMovieArchetypeQuadrupedBody.Limb;
  /**
   * The limb setting the upper bound.
   */
  highest?: AutoMovieArchetypeQuadrupedBody.Limb;
}
