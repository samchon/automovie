import type {
  IAutoMovieMinimumJerk,
  IAutoMovieMotionProfile,
  IAutoMovieMotionProfileBraked,
  IAutoMovieMotionProfileDamped,
  IAutoMovieMotionProfileJerkLimited,
  IAutoMovieMotionProfileMinimumJerk,
  IAutoMovieMotionProfilePendulum,
  IAutoMovieMotionProfileTrapezoid,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { motionProfilePendulum } from "./internal/motionProfilePendulum";
import { motionProfileRest } from "./internal/motionProfileRest";

/**
 * One joint's travel as a closed form of film seconds, for any entity: the
 * engine's owner of `IAutoMovieMotionProfile`.
 *
 * `prepare` admits a profile and plans it once; its `at` is a pure function of
 * film seconds, so any sampling rate and any order of reads gives the same
 * values bit for bit. No profile integrates: the minimum-jerk quintic, the
 * trapezoid, the double-S S-curve and the braked run are piecewise polynomials,
 * the closer an exponential, and the pendulum the Jacobi elliptic solution of
 * the rigid pendulum, exact at any amplitude below the inverted balance. Values
 * are in the joint's unit, rates per second and accelerations per second
 * squared.
 */
export namespace AutoMovieEngineMotionProfile {
  /**
   * Admit a profile and plan it.
   *
   * A `trapezoid` or `jerk-limited` move ends when its caps let it arrive, a
   * `braked` run when it stops; a move of no distance ends at its start. A
   * `damped` or `pendulum` profile never settles exactly and ends at infinity.
   * A pendulum's values are degrees about its rest, `pendulum.rest`, at the
   * hung body's small-swing angular frequency `ω = sqrt(m g A / I)`. The plan copies the profile's numbers, so
   * changing the caller's record afterwards changes nothing it returns.
   *
   * @param profile The profile.
   * @returns The plan, sampled at any film second.
   * @throws {Error} When a minimum-jerk window does not end after its start; a
   *   rate, acceleration, jerk, frequency, mass, moment or arm is not positive;
   *   or a pendulum's release is 180 degrees or more from rest, past the single
   *   libration well about the hanging balance.
   */
  export function prepare(
    profile: IAutoMovieMotionProfilePendulum,
  ): IPendulumPlan;
  export function prepare(
    profile: IAutoMovieMotionProfile,
  ): IAutoMovieMotionProfile.IPlan;
  export function prepare(
    profile: IAutoMovieMotionProfile,
  ): IAutoMovieMotionProfile.IPlan {
    switch (profile.type) {
      case "minimum-jerk":
        return prepareMinimumJerk({ ...profile });
      case "trapezoid":
      case "jerk-limited":
        return prepareRest({ ...profile });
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

  /** A planned pendulum. */
  export interface IPendulumPlan extends IAutoMovieMotionProfile.IPlan {
    /**
     * Its exact period, seconds, positive, `4 K(m) / ω` with `m = sin^2(θ0 /
     * 2)` (DLMF 22.19.2): `2 π / ω` for an infinitesimal swing, growing without
     * bound as the release nears the inverted balance.
     */
    period: number;
  }

  /** A joint's state at one end of a transfer. */
  export interface ITransferState {
    /** The value, in the joint's unit. */
    value: number;

    /** Its rate, the joint's unit per second. */
    rate: number;

    /** Its acceleration, the joint's unit per second squared. */
    acceleration: number;
  }

  /** One joint taken from a state to another within its limits. */
  export interface ITransferJoint {
    /** The state at the start. */
    from: ITransferState;

    /** The state at the end. */
    to: ITransferState;

    /** The greatest speed, the joint's unit per second, positive. */
    rate: number;

    /** The greatest acceleration, that unit per second squared, positive. */
    acceleration: number;

    /** The greatest jerk, that unit per second cubed, positive. */
    jerk: number;

    /** The least value the joint may pass through; none when absent. */
    minimum?: number;

    /** The greatest value the joint may pass through; none when absent. */
    maximum?: number;
  }

  /** Joints taken together from one set of states to another. */
  export interface ITransfer {
    /** The joints, at least one. */
    joints: readonly ITransferJoint[];

    /** The film second the transfer begins. */
    start: number;

    /** The least duration, seconds; the quickest possible when absent. */
    duration?: number;

    /**
     * `time` ends every joint together, `phase` also keeps the joints on a
     * straight line, and `none` lets each end alone; `time` when absent.
     */
    synchronize?: "time" | "phase" | "none";
  }

  /** A planned transfer. */
  export interface ITransferPlan {
    /** The film second the transfer begins. */
    start: number;

    /** The film second the last joint arrives. */
    end: number;

    /** The film second each joint arrives, in the joints' order. */
    arrivals: readonly number[];

    /** Prepare one joint's state by film second, its end states held outside. */
    at: (joint: number) => (t: number) => IAutoMovieMotionProfile.IState;
  }

  /** Why a transfer is refused. */
  export type TransferRefusal =
    | "joints"
    | "state"
    | "bounds"
    | "duration"
    | "phase";

  /**
   * Takes one or more joints from any state to any other in the least time,
   * within speed, acceleration and jerk limits.
   *
   * Use it for a robot arm, a crane or a stroke that starts or ends moving. For
   * a move from rest to rest in a stated window use a `minimum-jerk` profile
   * with `prepare`. For a path already drawn use
   * `AutoMovieEngineMotionTrajectoryPlanner`.
   *
   * Skill and seed change nothing here.
   *
   * Follows ruckig 14c9814, `src/ruckig/position_third_step1.cpp`,
   * `position_third_step2.cpp` and `include/ruckig/calculator_target.hpp`, MIT.
   *
   * @param transfer The joints, start, duration and synchronization.
   * @returns The plan, or a refusal: `joints` (axis `joints`) for none: give
   *   one; `state` (axis `joints[i].from` or `.to`) past its limits: slow it
   *   into `feasible`; `bounds` (axis `joints[i]`) for a move that leaves its
   *   range: widen it; `duration` (axis `duration`) too short: use one in
   *   `feasible`; `phase` (axis `synchronize`) for joints on no straight line:
   *   use `time`.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function transfer(
    transfer: ITransfer,
  ):
    | IAutoMovieEnginePrepared<ITransferPlan>
    | IAutoMovieEngineRefusal<TransferRefusal> {
    return pendingKernel("AutoMovieEngineMotionProfile.transfer", [transfer]);
  }
}

/*
 * A positive cap, refused where it is not.
 */
function positive(name: string, value: number): number {
  if (value <= 0)
    throw new Error(
      `AutoMovieEngineMotionProfile: ${name} ${value} is not positive`,
    );
  return value;
}

/*
 * The state held before a start and after an end.
 */
function rest(value: number): IAutoMovieMotionProfile.IState {
  return { value, rate: 0, acceleration: 0 };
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
  const before: IAutoMovieMotionProfile.IState = rest(from);
  const after: IAutoMovieMotionProfile.IState = rest(to);
  return {
    profile,
    start,
    end,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return before;
      if (t >= end) return after;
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

function prepareRest(
  profile:
    | IAutoMovieMotionProfileTrapezoid
    | IAutoMovieMotionProfileJerkLimited,
): IAutoMovieMotionProfile.IPlan {
  const from: number = profile.from;
  const to: number = profile.to;
  const start: number = profile.start;
  const distance: number = Math.abs(to - from);
  const rate: number = positive("rate", profile.rate);
  const acceleration: number = positive("acceleration", profile.acceleration);
  const layout: motionProfileRest.ILayout =
    profile.type === "trapezoid"
      ? motionProfileRest.trapezoid(distance, rate, acceleration)
      : motionProfileRest.jerkLimited(
          distance,
          rate,
          acceleration,
          positive("jerk", profile.jerk),
        );
  const end: number =
    distance === 0 ? start : start + 2 * layout.accelerating + layout.cruising;
  const before: IAutoMovieMotionProfile.IState = rest(from);
  if (distance === 0)
    return {
      profile,
      start,
      end,
      at: (): IAutoMovieMotionProfile.IState => before,
    };
  const after: IAutoMovieMotionProfile.IState = rest(to);
  return {
    profile,
    start,
    end,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return before;
      if (t >= end) return after;
      return motionProfileRest.sample(layout, from, to, t - start);
    },
  };
}

function prepareDamped(
  profile: IAutoMovieMotionProfileDamped,
): IAutoMovieMotionProfile.IPlan {
  const { from, to, start }: IAutoMovieMotionProfileDamped = profile;
  const omega: number = 2 * Math.PI * positive("frequency", profile.frequency);
  const gap: number = from - to;
  const stiffness: number = gap * omega * omega;
  const before: IAutoMovieMotionProfile.IState = rest(from);
  return {
    profile,
    start,
    end: Infinity,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return before;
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
  const rate: number = positive("rate", profile.rate);
  const travel: number = to - from;
  const duration: number = (2 * Math.abs(travel)) / rate;
  const end: number = start + duration;
  const before: IAutoMovieMotionProfile.IState = rest(from);
  if (travel === 0)
    return {
      profile,
      start,
      end,
      at: (): IAutoMovieMotionProfile.IState => before,
    };
  const after: IAutoMovieMotionProfile.IState = rest(to);
  const twice: number = 2 * travel;
  const acceleration: number = (-2 * travel) / (duration * duration);
  return {
    profile,
    start,
    end,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return before;
      if (t >= end) return after;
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
  const prepared: motionProfilePendulum.IPrepared =
    motionProfilePendulum.prepare(profile);
  const { release, start }: IAutoMovieMotionProfilePendulum = profile;
  const hanging: number = profile.pendulum.rest;
  const degree: number = 180 / Math.PI;
  const before: IAutoMovieMotionProfile.IState = rest(release);
  return {
    profile,
    start,
    end: Infinity,
    period: (4 * prepared.quarter) / prepared.omega,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return before;
      const swing: IAutoMovieMotionProfile.IState =
        motionProfilePendulum.sample(prepared, t - start);
      return {
        value: hanging + swing.value * degree,
        rate: swing.rate * degree,
        acceleration: swing.acceleration * degree,
      };
    },
  };
}
