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
 *
 * @evidence contracts/common.md#principled-implementation Prepares actual level-plane coordinate sources, signed outlines and per-quarter native fullness; named lateral constraints read the same original front field emitted to production.
 * @evidence contracts/common.md#clear-and-simple-design Returns one original view part and delegates every loft, join and skin to the engine.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Refuses nonpositive supports and failed scalar admission; it neither pins clinical C nor moves the head onto a realized trunk.
 * @evidence contracts/common.md#meaningful-documentation States source units, proxy fullness, axis drift, open overlap and the separate actual tape obligation.
 * @evidence contracts/performance.md#efficient-algorithms Sorted anatomical sites and spacing produce N stations; preparation and knot emission use O(N) storage with fixed-size named section solves.
 * @evidence contracts/performance.md#reuse-equivalent-work Neck radius and axis are prepared once; one front preparation supplies all source values and named width constraints.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns only the caller-owned part, its knot arrays and coordinate-source closures; temporary readers have no global lifetime.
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
