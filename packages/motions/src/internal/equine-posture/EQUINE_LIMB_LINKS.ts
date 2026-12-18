import type { AutoMovieQuadrupedLimb } from "@automovie/interface";

/** Each limb's links, from the shoulder or hip down. */
export const EQUINE_LIMB_LINKS: Readonly<
  Record<AutoMovieQuadrupedLimb, readonly [string, string, string, string]>
> = {
  leftFore: [
    "leftForeHumerus",
    "leftForeRadius",
    "leftForeCannon",
    "leftForePastern",
  ],
  rightFore: [
    "rightForeHumerus",
    "rightForeRadius",
    "rightForeCannon",
    "rightForePastern",
  ],
  leftHind: [
    "leftHindFemur",
    "leftHindTibia",
    "leftHindCannon",
    "leftHindPastern",
  ],
  rightHind: [
    "rightHindFemur",
    "rightHindTibia",
    "rightHindCannon",
    "rightHindPastern",
  ],
};
