import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";

/** What a declared contact freedom leaves open. */
export interface IContactMotions {
  readonly motions: readonly IBodyFreedom.IMotion[];
  /** Degrees about the motion's axis at which the reference holds the hand. */
  readonly bias: number;
  /** The axis in the frame of the working surface. */
  readonly axis: Vector;
}
