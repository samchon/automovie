import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { weightPlace } from "../weightPlace";
import { PALMS_TOWARD_BODY } from "./PALMS_TOWARD_BODY";
import { skinDistance } from "./skinDistance";

/**
 * A weight that stands on the floor over the middle of the feet.
 *
 * The bar of the deadlift stands over the navicular bone (Edington et al. 2018, Sports
 * 6(3):90, section 2.3).
 *
 * @param rests Metres from the floor to its grips; half a full disc when absent.
 * @returns The place.
 */
export function barOnFloor(
  rests: number = DISC_RADIUS,
): IAutoMovieMotionFrameTarget {
  return weightPlace({
    up: { from: { type: "root" }, metres: rests },
    ahead: skinDistance("footTopLeft"),
    palms: PALMS_TOWARD_BODY,
  });
}

/** Half of a full disc of a weightlifting barbell, metres. */
const DISC_RADIUS = 0.225;
