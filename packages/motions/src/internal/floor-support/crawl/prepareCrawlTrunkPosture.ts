import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { CRAWL_CHEST_TURN_SHARE } from "./CRAWL_CHEST_TURN_SHARE";

/**
 * Prepare the body tilted forward by a pitch at a ratio of the way down, its
 * pelvis turned about the spine's axis and the spine and the chest turning it
 * back, the arms hanging as the body's relaxed arms (`stand.relaxed`).
 * Parameter body: The body.
 * Parameter yaw: The heading, degrees about +Y.
 * Returns: A reader of the posture at the origin, with no limb goal, from the
 * whole-body pitch and neck flexion in degrees, the ratio of the way down,
 * and the pelvis's hike in degrees, positive lifting the left hip.
 */
export function prepareCrawlTrunkPosture(
  body: IAutoMovieMotionHumanBody,
  yaw: number,
): (
  degrees: number,
  neck: number,
  ratio: number,
  hike: number,
) => IAutoMovieMotionHumanPosture {
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = body.relaxed;
  return (degrees, neck, ratio, hike): IAutoMovieMotionHumanPosture => ({
    root: { x: 0, y: 0, z: 0 },
    yaw,
    pitch: degrees * ratio,
    roll: 0,
    joints: {
      ...relaxed,
      neck: [neck * ratio, 0, 0],
      hips: [0, 0, hike],
      spine: [0, 0, -(1 - CRAWL_CHEST_TURN_SHARE) * hike],
      chest: [0, 0, -CRAWL_CHEST_TURN_SHARE * hike],
    },
    limbs: {},
  });
}
