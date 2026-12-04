import type { AutoMovieHumanF1PathLaw } from "../../../generation/AutoMovieHumanF1PathLaw";

export const SKELETON: Readonly<Record<string, ISkeletonEntry>> = {
  trunk: { frames: ["pelvis", "thorax", "head"] },
  arm: { points: ["upperarm", "lowerarm", "hand", "middle1"] },
  hand: { points: ["upperarm", "lowerarm", "hand", "middle1"] },
  leg: { points: ["thigh", "calf", "foot"] },
};

type ISkeletonEntry = AutoMovieHumanF1PathLaw.ISkeletonEntry;
