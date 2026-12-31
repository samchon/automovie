import type { IAutoMovieHumanBodyAnatomy } from "@automovie/interface";

/**
 * A compact set of body measurements an author or a photo recovery supplies.
 *
 * Each field is the `IAutoMovieHumanBodyAnatomy` field of the same name, with
 * its site, protocol and units. Landmark heights stand above
 * the standing surface. The girth, breadth and depth at the chest, the natural
 * waist and the hip are separate measures. The bony biacromial breadth and the
 * soft-tissue bideltoid breadth are separate too. The two abdominal layers
 * require direct observations. Neither is inferred from a photograph.
 * Omitted measurements outside the survey can remain unknown.
 * `sex` selects the survey statistics behind both.
 */
export type IAutoMovieHumanMeasurements = Pick<
  IAutoMovieHumanBodyAnatomy,
  | "sex"
  | "stature"
  | "cervicaleHeight"
  | "sideNeckPointHeight"
  | "suprasternaleHeight"
  | "acromialHeight"
  | "axillaHeight"
  | "waistHeight"
  | "glutealFurrowHeight"
  | "midpatellaHeight"
  | "calfHeight"
  | "neckCircumference"
  | "biacromialBreadth"
  | "bideltoidBreadth"
  | "chestCircumference"
  | "chestBreadth"
  | "chestDepth"
  | "waistCircumference"
  | "waistBreadth"
  | "waistDepth"
  | "rectusAbdominisThickness"
  | "abdominalSubcutaneousFatThickness"
  | "breastBaseWidth"
  | "breastFoldHeight"
  | "breastProjection"
  | "breastUpperFullness"
  | "breastSag"
  | "trapeziusSlope"
  | "deltoidHeight"
  | "glutealFoldLength"
  | "hipCircumference"
  | "hipBreadth"
  | "buttockDepth"
  | "upperArmLength"
  | "forearmLength"
  | "upperArmCircumference"
  | "forearmCircumference"
  | "wristCircumference"
  | "inseam"
  | "thighCircumference"
  | "kneeCircumference"
  | "calfCircumference"
  | "ankleCircumference"
>;
