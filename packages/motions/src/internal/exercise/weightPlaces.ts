import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weightPlace } from "./weightPlace";

type Distance = weightPlace.IProps["up"];

/** Half of a full disc of a weightlifting barbell, metres. */
const DISC_RADIUS = 0.225;

const SHOULDER: IAutoMovieMotionFrameTarget = { type: "place", name: "shoulder", side: "left" };

/** The palms on a bar that hangs from long arms face the body. */
const TOWARD_BODY: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };

/** A distance from a region of the skin. */
function skin(site: AutoMovieHumanoidRegion, shares?: Distance["shares"]): Distance {
  return { from: { type: "site", site }, ...(shares === undefined ? {} : { shares }) };
}

/** A distance from the shoulders in shares of the arm; its whole length is 1. */
function arm(share: number): Distance {
  return { from: SHOULDER, shares: { upperArm: share, forearm: share, hand: share * 0.45 } };
}

/**
 * Midway between the shoulders and level, so that a weight at rest on it hangs plumb from
 * long arms, or stands over them, however the trunk tips.
 */
export const BETWEEN_SHOULDERS: IAutoMovieMotionFrameTarget = {
  type: "between",
  a: SHOULDER,
  b: { type: "place", name: "shoulder", side: "right" },
  axes: "root",
};

/** The skin behind the neck, which carries a bar through a squat. */
export const YOKE: IAutoMovieMotionFrameTarget = { type: "site", site: "yoke" };

/** The trunk, which carries what lies on or before it. */
export const CHEST: IAutoMovieMotionFrameTarget = { type: "link", link: "chest" };

/** A bar across the back of the shoulders, the palms ahead on it. */
export const BAR_ON_YOKE: IAutoMovieMotionFrameTarget = weightPlace({
  up: skin("yoke"),
  // @todo Waits for a held path's `against`, which lays the bar's own surface on the skin.
  //   It then replaces the fifth of a hand's breadth that stands for the bar's radius.
  ahead: skin("yoke", { handBreadth: -0.2 }),
  palms: { x: 0, y: 0, z: 1 },
});

/** A bar across the front of the shoulders, the palms under it. */
export const BAR_ON_SHOULDERS: IAutoMovieMotionFrameTarget = weightPlace({
  up: { from: SHOULDER, shares: { upperArmRadius: 0.4 } },
  ahead: { from: SHOULDER, shares: { upperArmRadius: 1.6 } },
  palms: { x: 0, y: 1, z: 0.3 },
});

/** An upright weight between the hands before the breastbone, the handles running down. */
export const BEFORE_CHEST: IAutoMovieMotionFrameTarget = weightPlace({
  up: skin("sternum", { forearm: 0.1 }),
  ahead: skin("sternum", { forearm: 0.45 }),
  palms: { x: -1, y: 0, z: 0 },
  along: { x: 0, y: -1, z: 0 },
});

/** A bar at long arms against the front of the thighs. */
export const BAR_AT_THIGHS: IAutoMovieMotionFrameTarget = weightPlace({
  up: arm(-0.97),
  ahead: skin("thighFrontLeft", { handBreadth: 0.2 }),
  palms: TOWARD_BODY,
});

/** A bar at long arms over the middle of the feet. */
export const BAR_OVER_FEET: IAutoMovieMotionFrameTarget = weightPlace({
  up: arm(-0.97),
  ahead: skin("footTopLeft"),
  palms: TOWARD_BODY,
});

/** A bar over the head on long arms, the palms up and ahead. */
export const BAR_OVERHEAD: IAutoMovieMotionFrameTarget = weightPlace({
  up: { from: SHOULDER, shares: { upperArm: 0.97, forearm: 0.97, hand: 0.3 } },
  ahead: { from: SHOULDER },
  palms: { x: 0, y: 0.7, z: 0.7 },
});

/**
 * A weight that stands on the floor over the middle of the feet.
 *
 * The bar of the deadlift stands over the navicular bone (Edington et al. 2018, Sports
 * 6(3):90, section 2.3).
 *
 * @param rests Metres from the floor to its grips; half a full disc when absent.
 * @returns The place.
 */
export function barOnFloor(rests: number = DISC_RADIUS): IAutoMovieMotionFrameTarget {
  return weightPlace({
    up: { from: { type: "root" }, metres: rests },
    ahead: skin("footTopLeft"),
    palms: TOWARD_BODY,
  });
}
