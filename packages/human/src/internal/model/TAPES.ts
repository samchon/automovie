import type {
  IAutoMovieBodyMeasure,
  IAutoMovieHumanBodyAnatomy,
} from "@automovie/interface";

export const TAPES = {
  stature: "stature",
  chestDepth: "chestDepth",
  chestBreadth: "chestBreadth",
  upperArmRadius: "axillaryArmCircumference",
  forearmRadius: "forearmCircumference",
  thighRadius: "thighCircumference",
  shankRadius: "calfCircumference",
} as const satisfies Partial<Record<keyof IAutoMovieBodyMeasure, keyof IAutoMovieHumanBodyAnatomy>>;
