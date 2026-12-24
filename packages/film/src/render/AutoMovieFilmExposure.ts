import { measurePictureExposure } from "../internal/exposure/measurePictureExposure";

/**
 * Brightness of the subjects in finished pictures. The `exposure` check of the
 * compiler's `film.inspect` compares these figures with declared limits.
 */
export namespace AutoMovieFilmExposure {
  export const measure = measurePictureExposure;
}
