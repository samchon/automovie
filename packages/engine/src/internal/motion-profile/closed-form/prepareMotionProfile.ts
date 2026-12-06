import type { IAutoMovieMotionProfile } from "@automovie/interface";

import { prepareBrakedMotionProfile } from "./prepareBrakedMotionProfile";
import { prepareDampedMotionProfile } from "./prepareDampedMotionProfile";
import { prepareMinimumJerkMotionProfile } from "./prepareMinimumJerkMotionProfile";
import { preparePendulumMotionProfile } from "./preparePendulumMotionProfile";
import { prepareRestMotionProfile } from "./prepareRestMotionProfile";

/** Admit a profile and capture its parameters before sampling. */
export function prepareMotionProfile(
  profile: IAutoMovieMotionProfile,
): IAutoMovieMotionProfile.IPlan {
  switch (profile.type) {
    case "minimum-jerk":
      return prepareMinimumJerkMotionProfile({ ...profile });
    case "trapezoid":
    case "jerk-limited":
      return prepareRestMotionProfile({ ...profile });
    case "damped":
      return prepareDampedMotionProfile({ ...profile });
    case "pendulum":
      return preparePendulumMotionProfile({
        ...profile,
        pendulum: { ...profile.pendulum },
      });
    case "braked":
      return prepareBrakedMotionProfile({ ...profile });
  }
}
