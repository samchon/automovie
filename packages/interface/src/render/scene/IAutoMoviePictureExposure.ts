import type { IAutoMovieRasterImage } from "./IAutoMovieRasterImage";
import type { IAutoMovieSemanticMask } from "./IAutoMovieSemanticMask";

/**
 * How bright one subject stands in one finished picture. All shares are of the
 * pixels that show the subject.
 */
export interface IAutoMoviePictureExposure {
  /** Semantic id of the subject, such as `node:hero`. */
  readonly subject: string;

  /**
   * Pixels that show it, those of its members and parts included. At least one.
   *
   * @minimum 1
   */
  readonly pixels: number;

  /**
   * Mean relative luminance of the display: 0 for black, 1 for full white. It is
   * the mean of light, not of the encoded bytes.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly luminance: number;

  /**
   * Share of the pixels with a colour channel at its greatest value, where the
   * picture holds no more detail.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly clipped: number;

  /**
   * Share of the pixels that are fully black.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly crushed: number;
}
export namespace IAutoMoviePictureExposure {
  /** Input of the measurement. */
  export interface IProps {
    /** The finished picture, as the viewer of the film sees it. */
    readonly picture: IAutoMovieRasterImage;

    /**
     * The mask pass of the same frame at the same size. A pixel whose colour is
     * none of the mask, such as a blended edge, counts for no subject.
     */
    readonly colors: IAutoMovieRasterImage;

    /** The mask that gives the colours their meaning. */
    readonly mask: Pick<IAutoMovieSemanticMask, "entries">;
  }

  /** What an author accepts. A limit that is left out is not checked. */
  export interface ILimits {
    /** Least and greatest mean luminance, both accepted. */
    readonly luminance?: readonly [least: number, greatest: number];

    /**
     * Greatest accepted share of clipped pixels.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly clipped?: number;

    /**
     * Greatest accepted share of black pixels.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly crushed?: number;
  }
}
