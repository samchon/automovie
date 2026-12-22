import type {
  IAutoMovieFilmOptics,
  IAutoMovieFilmView,
} from "@automovie/interface";

/** Project a compiled film view's solved focus and aperture onto IAutoMovieFilmOptics.ILens. */
export function filmLensFromView(
  view: Pick<IAutoMovieFilmView, "focus" | "settings">,
): IAutoMovieFilmOptics.ILens {
  return {
    fNumber: view.settings.aperture,
    focusDistance: view.focus,
  };
}
