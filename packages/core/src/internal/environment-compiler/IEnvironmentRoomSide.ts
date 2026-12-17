import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/**
 * One straight wall face of a room. The room lies to the left of the way from
 * `from` to `to`, as planar points whose `y` is the frame's `Z`.
 */
export interface IEnvironmentRoomSide {
  /** The outline's name of the edge, such as `-x` or `3`. */
  readonly edge: string;

  /** Its start. */
  readonly from: IAutoMoviePlanarPoint;

  /** Its end, where the next side starts. */
  readonly to: IAutoMoviePlanarPoint;
}
