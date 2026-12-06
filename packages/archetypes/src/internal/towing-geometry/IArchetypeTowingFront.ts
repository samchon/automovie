import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Declared wheel support and exact vertical coupling geometry for planar
 * towing.
 */
/**
 * The steering front axle of a four-wheeled towed vehicle: the pivot it turns
 * about and the contact that turns it.
 */
export interface IArchetypeTowingFront<Id extends string> {
  /**
   * The centre of the front axle in the trailer's model space, metres. It is
   * the pivot the front axle turns about, and it lies on the coupling's
   * centreline ahead of the rear axle.
   */
  pivot: IAutoMovieVector3;

  /**
   * The id of the trailer's `wheel` contact that steers the front axle. It
   * sits at `pivot` with its `+Y` axis upright, and its `travel` is the
   * steering lock in degrees; a trajectory that needs more is refused.
   */
  turn: Id;
}
