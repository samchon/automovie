import type { IAutoMovieVector2 } from "@automovie/interface";

import type { IHumanSkinContour } from "./IHumanSkinContour";

/** A contour seen from a point of its plane, `x` to the left and `y` to the front. */
export interface IHumanSkinTape {
  readonly contour: IHumanSkinContour;
  readonly flat: readonly IAutoMovieVector2[];

  /** The taut tape around it, in order. */
  readonly hull: readonly IAutoMovieVector2[];

  /** Length of that tape. */
  readonly girth: number;
}
