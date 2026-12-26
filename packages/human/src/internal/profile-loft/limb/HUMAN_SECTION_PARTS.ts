import type { IAutoMovieHumanParts } from "@automovie/interface";

import type { IHumanSkinForms } from "../IHumanSkinForms";

/** The one drawing that fits and joins the stations of each region. */
export const HUMAN_SECTION_PARTS = Object.freeze({
  neck: "trunk", chest: "trunk", trunk: "trunk", pelvis: "trunk",
  upperArm: "arm", lowerArm: "arm",
  upperLeg: "leg", lowerLeg: "leg",
  palm: "palm", foot: "foot",
  thumb: "fingers", index: "fingers", middle: "fingers", ring: "fingers", pinky: "fingers",
  bigtoe: "toes", indextoe: "toes", middletoe: "toes", ringtoe: "toes", littletoe: "toes",
} as const satisfies Record<IAutoMovieHumanParts.Region, keyof IHumanSkinForms>);
