import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

/**
 * Sizes that a cut of the separate body parts with a chin floor must report in millimetres.
 * A waist height or bust point may have no visible landmark. The two tapes over the joined
 * back have their own checks, since a buried wall must not lengthen the path.
 */
export const HUMAN_SKETCH_MEASURES: ReadonlySet<keyof IAutoMovieHumanBodyMeasures> = new Set([
  "stature", "chestCircumference", "chestBreadth", "chestDepth",
  "waistCircumference", "waistBreadth", "waistDepth", "highHipCircumference",
  "hipCircumference", "hipBreadth", "buttockDepth", "buttockHeight",
  "neckCircumference", "neckBaseCircumference", "upperArmCircumference",
  "axillaryArmCircumference", "elbowCircumference", "forearmCircumference",
  "forearmBreadth", "forearmDepth", "wristCircumference", "wristSkinBreadth",
  "wristDepth", "handCircumference", "thumbBreadth", "inseam", "thighCircumference",
  "kneeCircumference", "calfCircumference", "calfHeight", "ankleCircumference",
  "bimalleolarBreadth", "heelBreadth", "ballOfFootCircumference",
] as const);
