/**
 * The measures a Human's generator resolved that its rig cannot give, metres:
 * read from the person's identity (its given measures, or what its body
 * predicts), never from the joint centres, which sit inside the skin.
 *
 * `AutoMovieHumanCanonicalBody.prepare` fills it, and
 * `AutoMovieMotionHumanBody.create` copies it into the body's measure
 * (`IAutoMovieBodyMeasure`). It grows additively with each skin-surface measure
 * an owner needs.
 */
export interface IAutoMovieHumanBodyAnthropometry {
  /**
   * Breadth of the hand across the metacarpal heads, metres, the mean of both
   * hands: each hand's given `handBreadth` (`IAutoMovieHumanArmIdentity`), or
   * the breadth its body predicts from stature and hand circumference when
   * the hand is not measured.
   */
  handBreadth: number;
}

/**
 * Closed vocabularies mapping body tape controls to their resolved anatomical
 * fields. Runtime construction and admission remain with
 * AutoMovieHumanBodyAnatomy in Human.
 */
export namespace IAutoMovieHumanBodyAnthropometry {
  /** A body control whose unknown value takes its survey line on stature. */
  export type TapeControl =
    | "chest"
    | "underbust"
    | "waist"
    | "hip"
    | "neckBase"
    | "neck"
    | "bustSpan"
    | "neckToWaist"
    | "shoulderToApex"
    | "upperArmLength"
    | "lowerArmLength"
    | "bicep"
    | "elbow"
    | "forearm"
    | "wrist"
    | "handCircumference"
    | "inseam"
    | "thigh"
    | "knee"
    | "calf";

  /** An anatomy field that replaces a body control's tape or length. */
  export type TapeField =
    | "chestCircumference"
    | "underbustCircumference"
    | "waistCircumference"
    | "hipCircumference"
    | "neckBaseCircumference"
    | "neckCircumference"
    | "bustPointWidth"
    | "backNeckToWaist"
    | "sideNeckToBustPoint"
    | "upperArmLength"
    | "forearmLength"
    | "upperArmCircumference"
    | "elbowCircumference"
    | "forearmCircumference"
    | "wristCircumference"
    | "handCircumference"
    | "inseam"
    | "thighCircumference"
    | "kneeCircumference"
    | "calfCircumference";
}
