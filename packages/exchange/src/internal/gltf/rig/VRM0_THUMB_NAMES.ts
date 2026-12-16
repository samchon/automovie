import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Translate legacy VRM thumb names to the metacarpal-based joint names. */
export const VRM0_THUMB_NAMES: Readonly<Record<string, AutoMovieHumanoidBone>> = {
  leftThumbProximal: "leftThumbMetacarpal",
  leftThumbIntermediate: "leftThumbProximal",
  rightThumbProximal: "rightThumbMetacarpal",
  rightThumbIntermediate: "rightThumbProximal",
};
