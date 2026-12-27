import type { IAutoMovieVector2 } from "@automovie/interface";

/** A solid seen along one axis: its convex outline and how far it reaches along the axis, metres. */
export interface IProjectedPhysicalShape {
  /** Corners against the clock, fewer than three where the outline has no area. */
  readonly ring: IAutoMovieVector2[];

  /** Least coordinate along the axis. */
  readonly near: number;

  /** Greatest coordinate along the axis. */
  readonly far: number;
}
