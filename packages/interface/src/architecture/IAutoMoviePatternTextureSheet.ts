import type { IAutoMoviePatternTextureSheetFace } from "./IAutoMoviePatternTextureSheetFace";
import type { IAutoMoviePatternTextureSheetModule } from "./IAutoMoviePatternTextureSheetModule";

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
  | IAutoMoviePatternTextureSheetModule
  | IAutoMoviePatternTextureSheetFace;
