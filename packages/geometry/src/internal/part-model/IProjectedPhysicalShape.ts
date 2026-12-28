import type { IAutoMovieVector2 } from "@automovie/interface";

/** A solid seen along one axis: its convex outline and how far it reaches along the axis, metres. */
export interface IProjectedPhysicalShape {
  /** Corners against the clock, fewer than three where the outline has no area. */
  readonly ring: IAutoMovieVector2[];

  /** Least coordinate along the axis. */
  readonly near: number;

  /** Greatest coordinate along the axis. */
  readonly far: number;

  /** Least X coordinate of the projected ring. */
  readonly left: number;

  /** Greatest X coordinate of the projected ring. */
  readonly right: number;

  /** Least Y coordinate of the projected ring. */
  readonly bottom: number;

  /** Greatest Y coordinate of the projected ring. */
  readonly top: number;
}
