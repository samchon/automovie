import type { IAutoMovieMotionHumanBearing } from "@automovie/interface";

import type { CastRole } from "./CastRole";

/**
 * The performer a role names.
 */
export function subjectOf(
  partners: IAutoMovieMotionHumanBearing.ICouplePartners,
  role: CastRole,
): string {
  return role === "bearer"
    ? partners.bearer
    : role === "borne"
      ? partners.borne
      : partners.second!;
}
