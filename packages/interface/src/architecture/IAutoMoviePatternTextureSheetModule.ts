/**
 * A sheet that travels with each piece: every piece's centre samples the
 * sheet at `(0.5, 0.5)`.
 */
export interface IAutoMoviePatternTextureSheetModule {
  /** Every piece shows the same image, centred on the piece itself. */
  kind: "module";
}
