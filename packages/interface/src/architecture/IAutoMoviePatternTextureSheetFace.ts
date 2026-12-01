import type { IAutoMoviePatternPoint } from "./IAutoMoviePatternPoint";

/**
 * A sheet pinned to the face: each piece samples it where the piece's centre
 * sits relative to `origin`, turned by the piece's grain.
 */
export interface IAutoMoviePatternTextureSheetFace {
  /** One sheet runs across the whole face and pieces are cut out of it. */
  kind: "face";

  /** Face-local metre point the sheet's own origin sits at; finite. */
  origin: IAutoMoviePatternPoint;
}
