import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";

/** The selected frame in world metres. */
export interface IAutoMovieModelSiteSample {
  readonly type: "site";
  readonly frame: IAutoMovieTransform;
}
