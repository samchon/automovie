import { HUMAN_STERNAL_NOTCH_PROFILE_DEPTH } from "../../../internal/chest/sternal-notch-profile/HUMAN_STERNAL_NOTCH_PROFILE_DEPTH";
import { HUMAN_STERNAL_NOTCH_PROFILE_HALF } from "../../../internal/chest/sternal-notch-profile/HUMAN_STERNAL_NOTCH_PROFILE_HALF";
import { HUMAN_STERNAL_NOTCH_PROFILE_LOWER } from "../../../internal/chest/sternal-notch-profile/HUMAN_STERNAL_NOTCH_PROFILE_LOWER";
import { HUMAN_STERNAL_NOTCH_PROFILE_UPPER } from "../../../internal/chest/sternal-notch-profile/HUMAN_STERNAL_NOTCH_PROFILE_UPPER";
import { humanSternalNotchProfileHeight } from "../../../internal/chest/sternal-notch-profile/humanSternalNotchProfileHeight";

/**
 * The sternal notch's profile, the pit's side curve alone: a depth over the
 * wall against the normalised distance from the notch's centre over a
 * footprint of two half ellipses, `(1 - rho^2)^3` with its rim flat to the
 * second derivative, so the notch is its own piece with a C2 edge.
 *
 * The jugular notch is the hollow over the manubrium's upper border between
 * the sternal heads of the two sternocleidomastoids (Gray 1918); its floor is
 * the notch, its sides the muscles' heads, so it is wider than tall and
 * reaches further down over the manubrium than up toward the neck.
 */
export namespace AutoMovieHumanSternalNotchProfile {
  /**
   * Depth of the hollow at its centre, mm. Conventional, flagged: no
   * published skin depth of the jugular notch is on the record.
   */
  export const DEPTH = HUMAN_STERNAL_NOTCH_PROFILE_DEPTH;

  /**
   * Lateral half width of the footprint, mm: about half the gap between the
   * sternal heads of the sternocleidomastoids. Conventional, flagged.
   */
  export const HALF = HUMAN_STERNAL_NOTCH_PROFILE_HALF;

  /** Reach below the centre over the manubrium, mm. Conventional, flagged. */
  export const LOWER = HUMAN_STERNAL_NOTCH_PROFILE_LOWER;

  /** Reach above the centre toward the neck, mm. Conventional, flagged. */
  export const UPPER = HUMAN_STERNAL_NOTCH_PROFILE_UPPER;

  /**
   * The profile's height at a place of the footprint.
   *
   * @param u Lateral place from the centre, mm.
   * @param v Place along up from the centre, mm.
   * @returns The height over the wall, mm; negative (a hollow).
   */
  export function height(u: number, v: number): number {
    return humanSternalNotchProfileHeight(u, v);
  }
}
