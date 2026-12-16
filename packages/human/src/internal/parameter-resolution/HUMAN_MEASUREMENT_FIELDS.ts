import type { IAutoMovieHumanMeasurements } from "@automovie/interface";

/**
 * The compact measurement fields in `IAutoMovieHumanBodyAnatomy` declaration
 * order. The record type requires every field exactly once.
 */
export const HUMAN_MEASUREMENT_FIELDS: Readonly<Record<keyof IAutoMovieHumanMeasurements, true>> = {
  sex: true,
  stature: true,
  chestCircumference: true,
  waistCircumference: true,
  hipCircumference: true,
  neckCircumference: true,
  upperArmLength: true,
  forearmLength: true,
  upperArmCircumference: true,
  forearmCircumference: true,
  wristCircumference: true,
  inseam: true,
  thighCircumference: true,
  kneeCircumference: true,
  calfCircumference: true,
  biacromialBreadth: true,
  acromialHeight: true,
  cervicaleHeight: true,
  sideNeckPointHeight: true,
  suprasternaleHeight: true,
  axillaHeight: true,
  chestBreadth: true,
  chestDepth: true,
  waistHeight: true,
  waistBreadth: true,
  waistDepth: true,
  hipBreadth: true,
  buttockDepth: true,
  bideltoidBreadth: true,
  ankleCircumference: true,
  glutealFurrowHeight: true,
  midpatellaHeight: true,
  calfHeight: true,
};
