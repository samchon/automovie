import type { IAutoMovieOrientedPlane } from "@automovie/interface";

import type { ISectionWall } from "./ISectionWall";

/** Walls through outlines that stand in the section planes of one axis. */
export interface ISectionForm {
  readonly walls: readonly ISectionWall[];

  /** Whether the axis bends between the marks of the walls. */
  readonly round: boolean;

  /** The section plane at a station, in metres. */
  frame(station: number): IAutoMovieOrientedPlane;
}
