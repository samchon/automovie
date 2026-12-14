import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadMassSourceOf } from "../head-mass-source/humanHeadMassSourceOf";
import { HUMAN_HEAD_MASS_PART_ORDER } from "./HUMAN_HEAD_MASS_PART_ORDER";
import { HUMAN_HEAD_MASS_PART_SAMPLES } from "./HUMAN_HEAD_MASS_PART_SAMPLES";
import { HUMAN_HEAD_MASS_PART_SPACING } from "./HUMAN_HEAD_MASS_PART_SPACING";

/**
 * The head mass as a view part.
 *
 * @param plan The landmark skeleton, the vault exponent solved.
 * @param faceExponent The face plan's super-ellipse exponent (`AutoMovieHumanFacePlan.exponent`); absent, the head prior's row.
 * @param bottom The neck base's station, inside the trunk; absent, the neck ring's height.
 * @returns The part, chain name `head.mass`.
 */
export function humanHeadMassPartOf(
  plan: IAutoMovieHumanHeadLayout,
  faceExponent?: number,
  bottom?: number,
): IAutoMovieViewPart {
  return humanHeadMassSourceOf(
    plan,
    {
      spacing: HUMAN_HEAD_MASS_PART_SPACING,
      order: HUMAN_HEAD_MASS_PART_ORDER,
      samples: HUMAN_HEAD_MASS_PART_SAMPLES,
    },
    faceExponent,
    bottom,
  );
}
