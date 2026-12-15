import type {
  IAutoMovieMotionProfile,
  IAutoMovieMotionProfilePendulum,
} from "@automovie/interface";

import type { AutoMovieCoreMotionProfile } from "../../../motion/evaluation/AutoMovieCoreMotionProfile";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import type { IPreparedMotionPendulum } from "./IPreparedMotionPendulum";
import { createStationaryMotionProfileState } from "./createStationaryMotionProfileState";
import { prepareMotionPendulum } from "./prepareMotionPendulum";
import { prepareMotionPendulumSample } from "./prepareMotionPendulumSample";

/** Prepare a released pendulum's swing in degrees about its hanging rest. */
export function preparePendulumMotionProfile(
  profile: IAutoMovieMotionProfilePendulum,
): AutoMovieCoreMotionProfile.IPendulumPlan {
  const prepared: IPreparedMotionPendulum =
    prepareMotionPendulum(profile);
  const { release, start }: IAutoMovieMotionProfilePendulum = profile;
  const hanging: number = profile.pendulum.rest;
  const sampled: (t: number) => IAutoMovieMotionProfile.IState =
    prepareMotionPendulumSample(prepared);
  return {
    profile,
    start,
    end: Infinity,
    period: (4 * prepared.quarter) / prepared.omega,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return createStationaryMotionProfileState(release);
      const swing: IAutoMovieMotionProfile.IState = sampled(t - start);
      return {
        value: hanging + swing.value * RAD2DEG,
        rate: swing.rate * RAD2DEG,
        acceleration: swing.acceleration * RAD2DEG,
      };
    },
  };
}
