import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { IGroundBed } from "./IGroundBed";
import type { IGroundRelief } from "./IGroundRelief";
import type { IGroundSlope } from "./IGroundSlope";

/** A graded height rule prepared for any point. */
export interface IGradedGround {
  /** The rectangle that it covers. */
  readonly extent: IAutoMovieHeightRule.IExtent;

  /** Greatest height between the rule and a mesh drawn from it, metres. */
  readonly tolerance: number;

  /** The ground before grading. */
  readonly relief: IGroundRelief;

  /** Strips whose centre and shoulders divide the drawn mesh. */
  readonly lines?: readonly IAutoMovieHeightRule.IShapedLine[];

  /** Additional interpolation error in a triangle from blending after grading. */
  readonly borderError?: (corners: readonly number[], radius: number, rate: number, height: number) => number;

  /** Its beds in declared order. */
  readonly beds: readonly IGroundBed[];

  /**
   * Read the finished ground.
   *
   * @param bed The bed whose own climb is asked for; `null` for the ground just
   *   beyond every bed's border. The bed that holds the point when absent.
   */
  readonly at: (x: number, z: number, bed?: IGroundBed | null) => IGroundSlope;
}
