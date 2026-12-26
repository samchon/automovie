import type { IAutoMovieVector2 } from "@automovie/interface";

/** One closed surface round an axis, such as the skin of a body or the bore through it. */
export interface ISectionWall {
  /** Rising stations in metres at which the wall may have an edge. The first and the last are its ends. */
  readonly marks: readonly number[];

  /** Whether the wall faces into a channel. */
  readonly hole: boolean;

  /** 1 where its outlines run from the first axis of the section plane towards the second. */
  readonly turn: 1 | -1;

  /**
   * The points round the wall at a station, in metres of the section plane. Each stands in
   * line with the same one of every other station. Where the wall closes they are one place.
   */
  outline(station: number): readonly IAutoMovieVector2[];
}
