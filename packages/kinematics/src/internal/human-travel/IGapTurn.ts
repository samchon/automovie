import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a body has the turn that takes it through a gap, along its straight way through it. */
export interface IGapTurn {
  /** The middle between both soles in the middle of the gap. */
  readonly centre: IAutoMovieVector3;

  /** The level direction in which the body goes through. */
  readonly way: IAutoMovieVector3;

  /** Metres before and behind the middle at which the body enters and leaves the gap. */
  readonly before: number;
  readonly after: number;

  /** Metres of the way on which the body takes the turn on and off. */
  readonly turning: number;
}
