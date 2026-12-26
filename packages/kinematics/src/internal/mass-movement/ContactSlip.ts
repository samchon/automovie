import type {
  IAutoMovieMotionInterval,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Tells how fast the borne side of a contact passes the bearing one along their plane, in world
 * axes, metres per second.
 *
 * It is read at a second of a stretch, from its inner side at both ends, and is `null` where one
 * of both has no known movement.
 */
export type ContactSlip = (
  stretch: IAutoMovieMotionInterval,
  second: number,
  /** Index on the prepared slip grid, absent during adaptive subdivision. */
  sample?: number,
) => IAutoMovieVector3 | null;
