import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A goal carried about an axis: a door's handle, a crank or a swung tool.
 */
export interface IHumanArc {
  /** The goal it starts at. */
  goal: IAutoMovieRigidTransform;

  /** A point of the axis, metres. */
  centre: IAutoMovieVector3;

  /** The axis, unit length. */
  axis: IAutoMovieVector3;

  /** The turn about it, degrees, right-handed. */
  degrees: number;

  /** The second it leaves the goal, at rest. */
  start: number;

  /** The second it rests at the end of the arc. */
  end: number;
}
