import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Bones bearing together on one floor patch, or a legacy pattern. */
export type HumanFloorBearing = readonly AutoMovieHumanoidBone[] | RegExp;
