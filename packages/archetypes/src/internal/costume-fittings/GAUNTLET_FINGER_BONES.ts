import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/** The finger bone each moving part of a gauntlet rides when worn. */
export const GAUNTLET_FINGER_BONES: Readonly<
  Record<
    AutoMovieArchetypeArmour.FingerPart,
    AutoMovieArchetypeArmour.SegmentBone
  >
> = {
  fingers: "MiddleProximal",
  fingertips: "MiddleProximal",
  thumb: "ThumbProximal",
  "thumb-tip": "ThumbProximal",
};
