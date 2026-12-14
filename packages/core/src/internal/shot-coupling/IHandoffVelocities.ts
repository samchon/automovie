import { IAutoMovieVector3 } from "@automovie/interface";

/** A carried child's measured world velocities at the two handoff ends. */
export interface IHandoffVelocities {
  /** Metres per second as the hand takes the child. */
  grab?: IAutoMovieVector3;

  /** Metres per second as the hand lets the child go. */
  release?: IAutoMovieVector3;
}
