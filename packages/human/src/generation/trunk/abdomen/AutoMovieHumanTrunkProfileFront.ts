import type {
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkProfileFront,
} from "@automovie/interface";

import { humanTrunkProfileFrontCreate } from "../../../internal/trunk/trunk-profile-front/humanTrunkProfileFrontCreate";

/**
 * The trunk's front median profile alone: the forward place of the front
 * midline as a function of height, from the pubis through omphalion, the
 * xiphoid and the sternum to the suprasternal notch. It is a piece of its
 * own, the abdominal wall's side curve, so the sections' front places read
 * one curve with its own jets instead of each section inventing its own.
 *
 * It is the natural cubic spline through the keys' front places (C2 along the
 * height). The abdominal wall's own centre is the umbilical axis, ahead of
 * the lumbar spine's; this curve belongs to the wall, the back profile to the
 * spine.
 */
export namespace AutoMovieHumanTrunkProfileFront {
  /**
   * The profile through the keys.
   *
   * @param keys The column's keys by rising height.
   * @returns The profile.
   */
  export function create(
    keys: readonly IAutoMovieHumanTrunkKey[],
  ): IAutoMovieHumanTrunkProfileFront.IProfile {
    return humanTrunkProfileFrontCreate(keys);
  }
}
