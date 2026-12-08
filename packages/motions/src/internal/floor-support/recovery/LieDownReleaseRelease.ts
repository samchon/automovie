import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * The `release` of `lieDown.plan`, built from what that plan prepared.
 */

/**
 * The first unplanted phase begins at its actual released joints.
 */
export type LieDownReleaseRelease = (
  weight: number,
) => IAutoMovieMotionHumanPosture;
