import type { IAutoMovieHumanBodyAnthropometry } from "@automovie/interface";

/** The anatomy record's field for each body control it replaces. */
export const HUMAN_BODY_ANATOMY_TAPE_FIELD: Readonly<
  Record<
    IAutoMovieHumanBodyAnthropometry.TapeControl,
    IAutoMovieHumanBodyAnthropometry.TapeField
  >
> = {
  chest: "chestCircumference",
  underbust: "underbustCircumference",
  waist: "waistCircumference",
  hip: "hipCircumference",
  neckBase: "neckBaseCircumference",
  neck: "neckCircumference",
  bustSpan: "bustPointWidth",
  neckToWaist: "backNeckToWaist",
  shoulderToApex: "sideNeckToBustPoint",
  upperArmLength: "upperArmLength",
  lowerArmLength: "forearmLength",
  bicep: "upperArmCircumference",
  elbow: "elbowCircumference",
  forearm: "forearmCircumference",
  wrist: "wristCircumference",
  handCircumference: "handCircumference",
  inseam: "inseam",
  thigh: "thighCircumference",
  knee: "kneeCircumference",
  calf: "calfCircumference",
};
