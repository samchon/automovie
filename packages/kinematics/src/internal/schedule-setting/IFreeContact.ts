import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";

/** A contact with something that moves, at a second that nobody states. */
export interface IFreeContact {
  /** Number of the goal or the relation that begins with it. */
  readonly statement: number;

  /** Its moments, as the order of the bodies asks for them. */
  readonly open: AutoMovieKinematicsStretchOrder.IOpen;
}
