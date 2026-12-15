import type { AutoMovieHumanF1PathLaw } from "../../../generation/f1/AutoMovieHumanF1PathLaw";

/**
 * The skeletal datum line of a path: joint centres by their names in the placing table, or segment origins by their frames' names.
 * The limbs' are their bones' joint centres. The trunk's rig has no vertebra: its only skeletal datums are the origins of the pelvis
 * (the hip centres' midpoint), the thorax (suprasternale, a point on the front of the manubrium, not on the spine) and the head (the
 * bitragion midpoint), so the trunk's line is a stand-in whose place front to back is uncertain by the sternum-to-vertebral-body depth
 * at the thorax.
 */
export const HUMAN_F1_PATH_LAW_SKELETON: Readonly<Record<string, ISkeletonEntry>> = {
  trunk: { frames: ["pelvis", "thorax", "head"] },
  arm: { points: ["upperarm", "lowerarm", "hand", "middle1"] },
  hand: { points: ["upperarm", "lowerarm", "hand", "middle1"] },
  leg: { points: ["thigh", "calf", "foot"] },
};

type ISkeletonEntry = AutoMovieHumanF1PathLaw.ISkeletonEntry;
