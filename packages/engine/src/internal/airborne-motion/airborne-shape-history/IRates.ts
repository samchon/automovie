import type { IAutoMovieResolvedBones } from "@automovie/interface";

import type { AutoMovieEngineKinematicsTypes } from "../../../kinematics/AutoMovieEngineKinematicsTypes";

/**
 * Actual simultaneous common-frame bone-origin metres/second and angular
 * radians/second, derived for these exact current bones. Undefined or missing
 * mass-bearing rates retain the original stencil; supplied invalid numbers
 * retain physical admission failure. No whole-curve invariant or derivative
 * truth is inferred from callback identity.
 */
export type IRates = (
  t: number,
  bones: IAutoMovieResolvedBones,
) =>
  | readonly (
      | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
      | undefined
    )[]
  | undefined;
