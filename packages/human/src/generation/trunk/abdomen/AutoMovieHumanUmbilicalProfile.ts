import { HUMAN_UMBILICAL_PROFILE_DEPTH } from "../../../internal/trunk/umbilical-profile/HUMAN_UMBILICAL_PROFILE_DEPTH";
import { HUMAN_UMBILICAL_PROFILE_RADIUS } from "../../../internal/trunk/umbilical-profile/HUMAN_UMBILICAL_PROFILE_RADIUS";
import { humanUmbilicalProfileHeight } from "../../../internal/trunk/umbilical-profile/humanUmbilicalProfileHeight";

/**
 * The umbilicus's profile, the pit's side curve alone: a depth over the wall
 * against the normalised distance from the pit's centre, `(1 - rho^2)^3` with
 * its rim flat to the second derivative, so the pit is its own piece with a
 * C2 edge.
 */
export namespace AutoMovieHumanUmbilicalProfile {
  /**
   * Depth of the pit at its centre, mm. Conventional, flagged: the former
   * trunk's navel was 6 mm deep; no published depth is on the record.
   */
  export const DEPTH = HUMAN_UMBILICAL_PROFILE_DEPTH;

  /**
   * Radius of the pit's footprint, mm. Conventional, flagged: the former
   * trunk's navel had a half width of 11 mm.
   */
  export const RADIUS = HUMAN_UMBILICAL_PROFILE_RADIUS;

  /**
   * The profile's height at a normalised radius.
   *
   * @param rho Normalised distance from the pit's centre, 1 at the rim.
   * @returns The height over the wall, mm; negative (a pit).
   */
  export function height(rho: number): number {
    return humanUmbilicalProfileHeight(rho);
  }
}
