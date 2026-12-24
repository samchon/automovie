/**
 * The display copies that one acquired film compositor keeps, each RGBA8
 * without mip levels. Failed terminal owners remain reported; successful
 * disposal removes their rows, and these bounds are not proof of physical GPU
 * allocation or retirement.
 */
export interface IAutoMovieFilmDisplayTextureResidency {
  /** Identity of the compositor, such as `film-dissolve`. */
  owner: string;
  /** Retained display-copy width in pixels. */
  width: number;
  /** Retained display-copy height in pixels. */
  height: number;
  /** What each retained copy holds, one name per copy. */
  copies: readonly string[];
}
