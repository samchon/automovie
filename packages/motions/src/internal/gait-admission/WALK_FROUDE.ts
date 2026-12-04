import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanWalkParams } from "@automovie/interface";

import { WALK_ROOT_REFERENCE_HIP } from "../../compose/locomotion/WALK_ROOT_REFERENCE_HIP";

/*
 * Froude number of each pace. Normal uses the metabolic minimum reported for
 * ordinary limbs in Optimal walking speed following changes in limb geometry
 * (2011, PMID 21653821). Slow and fast are the slow and the fast outdoor
 * paces of healthy adults, 0.82 and 1.72 m/s (Murtagh, Mair, Aguiar,
 * Tudor-Locke and Murphy 2021, Sports Med 51:125, a meta-analysis of 35
 * studies; its fast pace includes "walk briskly"), as Froude numbers at the
 * reference hip (`walkRoot.REFERENCE_HIP`).
 */
export const WALK_FROUDE: Readonly<
  Record<NonNullable<IAutoMovieMotionHumanWalkParams["pace"]>, number>
> = {
  slow:
    0.82 ** 2 / (AutoMovieEngineGravity.STANDARD * WALK_ROOT_REFERENCE_HIP),
  normal: 0.25,
  fast:
    1.72 ** 2 / (AutoMovieEngineGravity.STANDARD * WALK_ROOT_REFERENCE_HIP),
};
