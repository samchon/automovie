import type { IAutoMovieViewPart } from "./IAutoMovieViewPart";

/**
 * Four separate shoulder outlines from the top view, with optional contact
 * offsets and splits. The front and side views retain the four support
 * extremes. Declare either a single split per quarter or ordered split
 * lists.
 */
export interface IAutoMovieViewPartTop {
  /** Select top-view quarter fullness and its contact controls. */
  kind: "top";

  /**
   * Dimensionless shoulder outline of each quarter, or of its first piece
   * when that quarter is split.
   */
  shoulders: IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline>;

  /**
   * Optional guide contact offsets in chart millimetres. At the ±u supports
   * they give v, and at the ±v supports they give u. Omission puts each
   * contact on its chart axis.
   */
  touch?: IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline>;

  /**
   * Optional single split point with tangent and following shoulder per
   * quarter. The first piece uses the guide's shoulder. Use this form when
   * pieces is absent.
   */
  splits?: IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.ISplit>;

  /**
   * Optional ordered split points within each quarter. The guide supplies the
   * first shoulder and each split supplies the following piece's shoulder. An
   * empty list leaves one piece. Use this form when splits is absent.
   */
  pieces?: IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.ISplit[]>;
}
