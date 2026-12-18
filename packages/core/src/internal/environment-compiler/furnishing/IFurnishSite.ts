import type {
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
} from "@automovie/interface";

/** The level face of a piece that another one lies on. */
export interface IFurnishSite {
  /** Its frame in the model's space, `+Y` up. */
  readonly frame: IAutoMovieTransform;

  /** Its outline in that frame; `y` is the frame's `Z`. */
  readonly ring: readonly IAutoMoviePlanarPoint[];
}
