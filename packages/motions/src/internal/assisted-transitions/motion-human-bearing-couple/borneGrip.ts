import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBearing,
} from "@automovie/interface";

/**
 * The borne region a hold grips, or null for a free hand or a clasp on the
 * other bearer.
 */
export function borneGrip(
  hold: IAutoMovieMotionHumanBearing.ICoupleHold | null,
): AutoMovieHumanoidRegion | null {
  return hold !== null && hold.grips.type === "borne"
    ? hold.grips.region
    : null;
}
