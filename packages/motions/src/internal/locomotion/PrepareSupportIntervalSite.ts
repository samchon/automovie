import type { IAutoMovieRigidTransform } from "@automovie/interface";

/*
 * The material used by the support interval and its exact local placement.
 */

/**
 * The full named frame at an action second.
 */
export type PrepareSupportIntervalSite = (
  t: number,
) => IAutoMovieRigidTransform;
