import type { AutoMovieHumanHairColor } from "./AutoMovieHumanHairColor";
import type { AutoMovieHumanHairCurl } from "./AutoMovieHumanHairCurl";
import type { AutoMovieHumanHairStyle } from "./AutoMovieHumanHairStyle";
import type { AutoMovieHumanHairline } from "./AutoMovieHumanHairline";
import type { IAutoMovieHumanHairDesign } from "./IAutoMovieHumanHairDesign";

/** Scalp hair as length, curl, colour and hairline. */
export interface IAutoMovieHumanScalpHair {
  /**
   * Hairstyle given as data, or the name of one of three cuts: `crop` is even
   * all over and leaves the crown's whorl, standing up to 30 mm and falling
   * beyond; `short` has a longer top swept away from a side parting; `bob` is
   * parted at the midline, sweeps clear of the face and hangs to a level cut,
   * at most to the shoulders.
   */
  style: AutoMovieHumanHairStyle | IAutoMovieHumanHairDesign;

  /** Hair colour. */
  color: AutoMovieHumanHairColor;

  /**
   * Length of the longest scalp hair from the scalp to the tip, straightened,
   * millimetres; zero is a shaved scalp. The style shapes how lengths vary over
   * the scalp: a crop is even, a short cut tapers from this at the crown to
   * 0.77 of it at the sides and 0.52 at the back, and a bob ends at a level
   * this far below the vertex, so hair that crosses the head on its way there
   * is longer. The locks and the cut line of a style given as data take shares
   * of this length.
   *
   * @minimum 0
   * @maximum 1500
   */
  length: number;

  /**
   * Curl pattern as one of the eight L'Oréal types, from straight (I) to
   * tightly coiled (VIII), defined by curve diameter, curl index, waves and
   * twists (as reviewed by Callender et al. 2026, J Cosmet Dermatol
   * 25(4):e70828).
   */
  curl: AutoMovieHumanHairCurl;

  /**
   * Shape of the anterior hairline: `round` is a smooth concave contour;
   * `mShaped` has marked recession at the temples; `rectangular` is a
   * horizontal frontal margin with mild recession; `bellShaped` raises the
   * midline point; `triangular` descends almost straight from the central
   * forehead to the temples.
   */
  hairline: AutoMovieHumanHairline;

  /**
   * Hairs on a square centimetre of the scalp, 200 by default, a full head.
   * Fewer leave the scalp in sight between them.
   *
   * @minimum 10
   * @maximum 400
   */
  density?: number;

  /**
   * Height of the hair over the crown, millimetres, 16 by default. Hair that
   * falls from a part has one, a bob or a crop past 47 mm. The other cuts and a
   * style given as data lift their hair by rules of their own.
   *
   * @minimum 0
   * @maximum 40
   */
  lift?: number;

  /**
   * Height by which the frontal hairline has moved up from its usual place,
   * millimetres, 0 by default. A negative one leaves a lower forehead.
   *
   * @minimum -20
   * @maximum 60
   */
  recession?: number;
}
