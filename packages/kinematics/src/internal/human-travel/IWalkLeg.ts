import type { IAutoMovieVector3 } from "@automovie/interface";

/** One leg of a walking body, in the frame of its root at rest. */
export interface IWalkLeg {
  readonly hip: IAutoMovieVector3;
  readonly ankle: IAutoMovieVector3;
  /** Where the knee points. */
  readonly pole: IAutoMovieVector3;
  readonly thigh: number;
  readonly shank: number;
  /** The straight leg. */
  readonly reach: number;
  /** The folded leg. */
  readonly minimum: number;
  /** The heel and the ball under the sole, from the ankle. */
  readonly heel?: IAutoMovieVector3;
  readonly ball?: IAutoMovieVector3;
}
