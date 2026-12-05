import type {
  IAutoMovieMinimumJerk,
  IAutoMovieMotionProfile,
  IAutoMovieMotionProfileBraked,
  IAutoMovieMotionProfileDamped,
  IAutoMovieMotionProfileMinimumJerk,
  IAutoMovieMotionProfilePendulum,
} from "@automovie/interface";

import { createStationaryMotionProfileState } from "./createStationaryMotionProfileState";
import type { IPreparedMotionPendulum } from "./IPreparedMotionPendulum";
import { prepareMotionPendulum } from "./prepareMotionPendulum";
import { prepareMotionPendulumSample } from "./prepareMotionPendulumSample";
import { prepareRestMotionProfile } from "./prepareRestMotionProfile";
import { requirePositiveMotionProfileValue } from "./requirePositiveMotionProfileValue";
import type { AutoMovieEngineMotionProfile } from "../../../motion/AutoMovieEngineMotionProfile";
import { AutoMovieEngineMotionSampling } from "../../../motion/AutoMovieEngineMotionSampling";

/** Admit a profile and capture its parameters before sampling. */
export function prepareMotionProfile(
  profile: IAutoMovieMotionProfile,
): IAutoMovieMotionProfile.IPlan {
  switch (profile.type) {
    case "minimum-jerk":
      return prepareMinimumJerk({ ...profile });
    case "trapezoid":
    case "jerk-limited":
      return prepareRestMotionProfile({ ...profile });
    case "damped":
      return prepareDamped({ ...profile });
    case "pendulum":
      return preparePendulum({
        ...profile,
        pendulum: { ...profile.pendulum },
      });
    case "braked":
      return prepareBraked({ ...profile });
  }
}

function prepareMinimumJerk(
  profile: IAutoMovieMotionProfileMinimumJerk,
): IAutoMovieMotionProfile.IPlan {
  const { from, to, start, end }: IAutoMovieMotionProfileMinimumJerk = profile;
  const duration: number = end - start;
  if (duration <= 0)
    throw new Error(
      `AutoMovieEngineMotionProfile: a minimum-jerk window ${start} to ${end} s does not end after it starts`,
    );
  const travel: number = to - from;
  const square: number = duration * duration;
  const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    profile,
    start,
    end,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return createStationaryMotionProfileState(from);
      if (t >= end) return createStationaryMotionProfileState(to);
      // The quintic's derivatives are per unit of normalised time.
      const shape: IAutoMovieMinimumJerk.IProfile = jerk.profile(
        (t - start) / duration,
      );
      return {
        value: from + travel * shape.s,
        rate: (travel * shape.ds) / duration,
        acceleration: (travel * shape.dds) / square,
      };
    },
  };
}

function prepareDamped(
  profile: IAutoMovieMotionProfileDamped,
): IAutoMovieMotionProfile.IPlan {
  const { from, to, start }: IAutoMovieMotionProfileDamped = profile;
  const omega: number = 2 * Math.PI * requirePositiveMotionProfileValue("frequency", profile.frequency);
  const gap: number = from - to;
  const stiffness: number = gap * omega * omega;
  return {
    profile,
    start,
    end: Infinity,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return createStationaryMotionProfileState(from);
      // x = to + gap (1 + w t) e^(-w t), so x' = -gap w^2 t e^(-w t) and x'' = gap w^2 (w t - 1) e^(-w t).
      const tau: number = t - start;
      const decay: number = Math.exp(-omega * tau);
      return {
        value: to + gap * (1 + omega * tau) * decay,
        rate: -stiffness * tau * decay,
        acceleration: stiffness * (omega * tau - 1) * decay,
      };
    },
  };
}

function prepareBraked(
  profile: IAutoMovieMotionProfileBraked,
): IAutoMovieMotionProfile.IPlan {
  const { from, to, start }: IAutoMovieMotionProfileBraked = profile;
  const rate: number = requirePositiveMotionProfileValue("rate", profile.rate);
  const travel: number = to - from;
  const duration: number = (2 * Math.abs(travel)) / rate;
  const end: number = start + duration;
  if (travel === 0)
    return {
      profile,
      start,
      end,
      at: (): IAutoMovieMotionProfile.IState => createStationaryMotionProfileState(from),
    };
  const twice: number = 2 * travel;
  const acceleration: number = (-2 * travel) / (duration * duration);
  return {
    profile,
    start,
    end,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return createStationaryMotionProfileState(from);
      if (t >= end) return createStationaryMotionProfileState(to);
      // x = from + D u (2 - u), so x' = 2 D (1 - u) / T and x'' = -2 D / T^2.
      const u: number = (t - start) / duration;
      return {
        value: from + travel * (u * (2 - u)),
        rate: (twice * (1 - u)) / duration,
        acceleration,
      };
    },
  };
}

function preparePendulum(
  profile: IAutoMovieMotionProfilePendulum,
): AutoMovieEngineMotionProfile.IPendulumPlan {
  const prepared: IPreparedMotionPendulum =
    prepareMotionPendulum(profile);
  const { release, start }: IAutoMovieMotionProfilePendulum = profile;
  const hanging: number = profile.pendulum.rest;
  const degree: number = 180 / Math.PI;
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
        value: hanging + swing.value * degree,
        rate: swing.rate * degree,
        acceleration: swing.acceleration * degree,
      };
    },
  };
}
