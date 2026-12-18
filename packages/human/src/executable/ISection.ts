import type { IAutoMovieVector2 } from "@automovie/interface";

/** The hull of a cut in a frame of its own, `x` to the front and `y` to the side. */
export interface ISection {
  readonly points: readonly IAutoMovieVector2[];
  readonly hull: readonly IAutoMovieVector2[];
  readonly front: number;
  readonly back: number;
  readonly lateral: number;
  readonly medial: number;

  /** How far to the front the widest lateral point lies. */
  readonly widest: number;
  readonly girth: number;
}
