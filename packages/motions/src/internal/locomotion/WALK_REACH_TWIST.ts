import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";

import { walkHipTwist } from "./walkHipTwist";

/**
 * The largest heading, degrees, a foot may keep from the pelvis: the hip's
 * own internal and external rotation (`AutoMovieEngineDefaultHumanoidRom`, 45° either way,
 * `walkHipTwist`); a turn that asks more is taken by spinning on the ball of
 * the foot (a spin turn, Hase and Stein 1999).
 */
export const WALK_REACH_TWIST: number = walkHipTwist(
  AutoMovieEngineDefaultHumanoidRom,
);
