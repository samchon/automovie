import type {
  IAutoMovieFilmOptics,
  IAutoMovieFilmView,
} from "@automovie/interface";

/**
 * Project a compiled film view's solved focus and aperture onto IAutoMovieFilmOptics.ILens.
 *
 * A pupil without a width draws everything sharp, so it is the greatest stop there is.
 */
export function filmLensFromView(
  view: Pick<IAutoMovieFilmView, "focus" | "settings"> & Partial<Pick<IAutoMovieFilmView, "pupilDiameter">>,
): IAutoMovieFilmOptics.ILens {
  return {
    fNumber: view.pupilDiameter === 0
      ? Number.MAX_VALUE
      : view.settings.aperture,
    focusDistance: view.focus,
  };
}
