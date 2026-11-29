import type { IAutoMoviePatternPoint } from "./IAutoMoviePatternPoint";

/**
 * Where one material's texture sheet is pinned on the face.
 *
 * The two answers are the two things a repeated finish can mean. A tile carries
 * its own image, so every piece shows the same one and the sheet travels with
 * the piece. A slab, a board, and a panel are cut out of one sheet, so where a
 * piece sits decides what it shows, and the sheet stays where the face put it.
 *
 * `patternTextureTransforms` reads it: `module` makes each piece's centre
 * sample the sheet at `(0.5, 0.5)`, while `face` places each piece's centre on
 * the sheet measured from `origin`, turned by the piece's grain and divided by
 * the tile size.
 */
export type IAutoMoviePatternTextureSheet =
  | IAutoMoviePatternTextureSheet.IModule
  | IAutoMoviePatternTextureSheet.IFace;

export namespace IAutoMoviePatternTextureSheet {
  /**
   * A sheet that travels with each piece: every piece's centre samples the
   * sheet at `(0.5, 0.5)`.
   */
  export interface IModule {
    /** Every piece shows the same image, centred on the piece itself. */
    kind: "module";
  }

  /**
   * A sheet pinned to the face: each piece samples it where the piece's centre
   * sits relative to `origin`, turned by the piece's grain.
   */
  export interface IFace {
    /** One sheet runs across the whole face and pieces are cut out of it. */
    kind: "face";

    /** Face-local metre point the sheet's own origin sits at; finite. */
    origin: IAutoMoviePatternPoint;
  }
}
