import type { IAutoMovieMotionFrameTargetProportional } from "@automovie/interface";

/**
 * A place ahead of the chest on the performer's heading: shoulder half-widths
 * aside (positive to the performer's left), metres up and forearm lengths ahead.
 */
export function chestPlace(
  aside: number,
  up: number,
  ahead: number,
): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional",
    of: { type: "link", link: "chest" },
    axes: "heading",
    ...(aside === 0 ? {} : { x: { shares: { shoulderHalfWidth: aside } } }),
    y: { metres: up },
    z: { shares: { forearm: ahead } },
  };
}
