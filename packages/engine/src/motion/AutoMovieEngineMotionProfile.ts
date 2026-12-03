import type {
  IAutoMovieMinimumJerk,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionProfile,
  IAutoMovieMotionProfileBraked,
  IAutoMovieMotionProfileDamped,
  IAutoMovieMotionProfileJerkLimited,
  IAutoMovieMotionProfileMinimumJerk,
  IAutoMovieMotionProfilePendulum,
  IAutoMovieMotionProfileTrapezoid,
} from "@automovie/interface";

import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { motionProfilePendulum } from "./internal/motionProfilePendulum";
import { motionProfileRest } from "./internal/motionProfileRest";
import { motionProfileTransfer } from "./internal/motionProfileTransfer";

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
   * If an endpoint velocity or acceleration rules out an interval of arrival
   * times, synchronization chooses the earliest feasible time after it.
   *
   * @param transfer The joints, start, duration and synchronization.
   * @returns The plan, or a refusal: `joints` (axis `joints`) for none: give
   *   one; `state` (axis `joints[i].from` or `.to`) past its limits: slow it
   *   into `feasible`; `bounds` (axis `joints[i]`) for a move that leaves its
   *   range: widen it; `duration` (axis `duration`) too short: use one in
   *   `feasible`; `phase` (axis `synchronize`) for joints on no straight line:
   *   use `time`.
   */
  export function transfer(
    transfer: ITransfer,
  ):
    | IAutoMovieMotionPreparationSuccess<ITransferPlan>
    | IAutoMovieEngineRefusal<TransferRefusal> {
    const { start, duration, joints, synchronize = "time" } = transfer;
    if (joints.length === 0)
      return { success: false, type: "joints", axis: "joints", value: 0,
        feasible: { type: "range", minimum: 1, maximum: null, unit: "joints" },
        fix: "Supply at least one joint." };
    for (const [i, joint] of joints.entries()) {
      for (const cap of ["jerk", "acceleration", "rate"] as const) {
        if (joint[cap] <= 0)
          return { success: false, type: "state", axis: `joints[${i}].${cap}`,
            value: joint[cap], feasible: null, fix: "Supply a positive limit." };
      }
      for (const boundary of ["from", "to"] as const) {
        const state = joint[boundary];
        for (const quantity of ["rate", "acceleration"] as const) {
          if (Math.abs(state[quantity]) > joint[quantity])
            return { success: false, type: "state", axis: `joints[${i}].${boundary}`,
              value: state[quantity], feasible: { type: "range",
                minimum: -joint[quantity], maximum: joint[quantity],
                unit: quantity === "rate" ? "unit/s" : "unit/s²" },
              fix: `Reduce the boundary ${quantity}.` };
        }
        if (state.value < (joint.minimum ?? -Infinity) || state.value > (joint.maximum ?? Infinity))
          return { success: false, type: "bounds", axis: `joints[${i}]`, value: state.value,
            feasible: { type: "range", minimum: joint.minimum ?? null,
              maximum: joint.maximum ?? null, unit: "unit" }, fix: "Widen the joint range." };
      }
    }
    if (joints.some(({ from, to }) => from.rate || to.rate || from.acceleration || to.acceleration))
      return movingTransfer(transfer);
    const independent = joints.map((joint) =>
      prepareRest({
        type: "jerk-limited",
        start: 0,
        from: joint.from.value,
        to: joint.to.value,
        rate: joint.rate,
        acceleration: joint.acceleration,
        jerk: joint.jerk,
      }),
    );
    const displacement = joints.map(
      (joint) => joint.to.value - joint.from.value,
    );
    // Phase synchronization projects every moving joint's caps onto one unit path.
    const moving = joints.flatMap((joint, i) =>
      displacement[i] === 0
        ? []
        : [
            {
              rate: joint.rate / Math.abs(displacement[i]),
              acceleration: joint.acceleration / Math.abs(displacement[i]),
              jerk: joint.jerk / Math.abs(displacement[i]),
            },
          ],
    );
    const phase = synchronize === "phase" && moving.length > 0
      ? prepareRest({
          type: "jerk-limited",
          start: 0,
          from: 0,
          to: 1,
          rate: Math.min(...moving.map((limit) => limit.rate)),
          acceleration: Math.min(...moving.map((limit) => limit.acceleration)),
          jerk: Math.min(...moving.map((limit) => limit.jerk)),
        })
      : undefined;
    const minimum = phase?.end ?? Math.max(...independent.map((plan) => plan.end));
    if (duration !== undefined && duration < minimum)
      return { success: false, type: "duration", axis: "duration", value: duration,
        feasible: { type: "range", minimum, maximum: null, unit: "s" },
        fix: "Allow the minimum travel time." };
    const span = duration ?? minimum;
    const arrivals = independent.map((plan) => start + (synchronize === "none"
      ? Math.max(plan.end, duration ?? 0) : span));
    const readers = independent.map((plan, i) => {
      const basis = phase ?? plan;
      const interval = arrivals[i] - start;
      const scale = interval === 0 ? 0 : basis.end / interval;
      const offset = phase ? joints[i].from.value : 0;
      const gain = phase ? displacement[i] : 1;
      const begin = joints[i].from.value;
      const finish = joints[i].to.value;
      return (t: number): IAutoMovieMotionProfile.IState => {
        if (t <= start) return rest(begin);
        if (t >= start + interval) return rest(finish);
        const sample = basis.at((t - start) * scale);
        return {
          value: offset + gain * sample.value,
          rate: gain * scale * sample.rate,
          acceleration: gain * scale * scale * sample.acceleration,
        };
      };
    });
    return {
      success: true,
      value: {
        start,
        end: start + span,
        arrivals,
        at: (joint: number) => readers[joint],
      },
    };
  }
}

/** Synchronize jerk sections without stretching the prescribed boundary derivatives. */
function movingTransfer(input: AutoMovieEngineMotionProfile.ITransfer):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionProfile.ITransferPlan>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionProfile.TransferRefusal> {
  const { joints, start, synchronize = "time", duration } = input;
  const insufficient = (value: number, minimum?: number): IAutoMovieEngineRefusal<"duration"> => ({
    success: false,
    type: "duration",
    axis: "duration",
    value,
    feasible: minimum === undefined
      ? null
      : { type: "range", minimum, maximum: null, unit: "s" },
    fix: "Allow a feasible transfer duration.",
  });
  if (synchronize === "phase") {
    const vectors = joints.map(({ from, to }) => [
      to.value - from.value,
      from.rate,
      to.rate,
      from.acceleration,
      to.acceleration,
    ]);
    const reference = vectors.findIndex((vector) =>
      vector.some((v) => v !== 0),
    );
    const axis = vectors[reference];
    const component = axis.indexOf(
      axis.reduce((a, b) => Math.abs(a) > Math.abs(b) ? a : b),
    );
    const gains = vectors.map((vector) => vector[component] / axis[component]);
    if (vectors.some((vector, i) => vector.some((v, k) =>
      Math.abs(v - gains[i] * axis[k]) > 1e-12 * Math.max(1, Math.abs(v)))))
      return { success: false, type: "phase", axis: "synchronize", value: reference,
        feasible: null, fix: "Use time synchronization for noncollinear boundaries." };
    const cap = (key: "rate" | "acceleration" | "jerk") => Math.min(...joints.map(
      (joint, i) => gains[i] === 0 ? Infinity : joint[key] / Math.abs(gains[i])));
    const source = joints[reference];
    const combined = {
      ...source,
      from: { ...source.from, value: 0 },
      to: { ...source.to, value: axis[0] },
      rate: cap("rate"),
      acceleration: cap("acceleration"),
      jerk: cap("jerk"),
    };
    const block = motionProfileTransfer.prepareTransferBlock(combined);
    if (!block || (duration !== undefined && duration < block.fastest.end))
      return insufficient(duration ?? 0, block?.fastest.end);
    const interval = motionProfileTransfer.synchronizeTransferTime(
      [block],
      duration ?? 0,
    );
    const plan = motionProfileTransfer.transferAtDuration(
      combined,
      block,
      interval,
    );
    if (!plan) return insufficient(interval);
    const origins = joints.map((joint) => joint.from.value);
    for (const [i, joint] of joints.entries()) {
      const a = origins[i] + gains[i] * plan.minimum;
      const b = origins[i] + gains[i] * plan.maximum;
      const failure = transferBounds(joint, i, Math.min(a, b), Math.max(a, b));
      if (failure) return failure;
    }
    const end = start + plan.end;
    const from = joints.map((joint) => ({ ...joint.from }));
    const to = joints.map((joint) => ({ ...joint.to }));
    return {
      success: true,
      value: {
        start,
        end,
        arrivals: joints.map(() => end),
        at: (i) => (t) => {
          if (t <= start) return { ...from[i] };
          if (t >= end) return { ...to[i] };
          const s = plan.at(t - start);
          return {
            value: origins[i] + gains[i] * s.value,
            rate: gains[i] * s.rate,
            acceleration: gains[i] * s.acceleration,
          };
        },
      },
    };
  }
  const independent: motionProfileTransfer.ITransferBlock[] = [];
  for (const joint of joints) {
    const block = motionProfileTransfer.prepareTransferBlock(joint);
    if (!block) return insufficient(duration ?? 0);
    independent.push(block);
  }
  const minimum = Math.max(...independent.map((block) => block.fastest.end));
  if (duration !== undefined && duration < minimum) return insufficient(duration, minimum);
  const common = synchronize === "time"
    ? motionProfileTransfer.synchronizeTransferTime(
        independent,
        duration ?? minimum,
      )
    : undefined;
  const arrivals: number[] = [];
  const readers: Array<(t: number) => IAutoMovieMotionProfile.IState> = [];
  for (const [i, joint] of joints.entries()) {
    const block = independent[i];
    const interval = common ?? motionProfileTransfer.synchronizeTransferTime([block], duration ?? 0);
    const plan = motionProfileTransfer.transferAtDuration(
      joint,
      block,
      interval,
    );
    if (!plan) return insufficient(interval);
    const failure = transferBounds(joint, i, plan.minimum, plan.maximum);
    if (failure) return failure;
    const arrival = start + interval;
    arrivals.push(arrival);
    readers.push((t) => plan.at(t >= arrival ? interval : t - start));
  }
  return {
    success: true,
    value: {
      start,
      end: Math.max(...arrivals),
      arrivals,
      at: (i) => readers[i],
    },
  };
}

function transferBounds(joint: AutoMovieEngineMotionProfile.ITransferJoint, index: number,
  minimum: number, maximum: number): IAutoMovieEngineRefusal<"bounds"> | undefined {
  const below = minimum < (joint.minimum ?? -Infinity);
  if (!below && maximum <= (joint.maximum ?? Infinity)) return undefined;
  return {
    success: false,
    type: "bounds",
    axis: `joints[${index}]`,
    value: below ? minimum : maximum,
    feasible: {
      type: "range",
      minimum: joint.minimum ?? null,
      maximum: joint.maximum ?? null,
      unit: "unit",
    },
    fix: "Widen the joint range.",
  };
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
  return {
    profile,
    start,
    end,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return rest(from);
      if (t >= end) return rest(to);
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
      ? motionProfileRest.prepareTrapezoid(distance, rate, acceleration)
      : motionProfileRest.prepareJerkLimited(
          distance,
          rate,
          acceleration,
          positive("jerk", profile.jerk),
        );
  const end: number =
    distance === 0 ? start : start + 2 * layout.accelerating + layout.cruising;
  if (distance === 0)
    return {
      profile,
      start,
      end,
      at: (): IAutoMovieMotionProfile.IState => rest(from),
    };
  const sampled: (t: number) => IAutoMovieMotionProfile.IState =
    motionProfileRest.prepareSample(layout, from, to);
  return {
    profile,
    start,
    end,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return rest(from);
      if (t >= end) return rest(to);
      return sampled(t - start);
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
  return {
    profile,
    start,
    end: Infinity,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return rest(from);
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
  if (travel === 0)
    return {
      profile,
      start,
      end,
      at: (): IAutoMovieMotionProfile.IState => rest(from),
    };
  const twice: number = 2 * travel;
  const acceleration: number = (-2 * travel) / (duration * duration);
  return {
    profile,
    start,
    end,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return rest(from);
      if (t >= end) return rest(to);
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
  const sampled: (t: number) => IAutoMovieMotionProfile.IState =
    motionProfilePendulum.prepareSample(prepared);
  return {
    profile,
    start,
    end: Infinity,
    period: (4 * prepared.quarter) / prepared.omega,
    at: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < start) return rest(release);
      const swing: IAutoMovieMotionProfile.IState = sampled(t - start);
      return {
        value: hanging + swing.value * degree,
        rate: swing.rate * degree,
        acceleration: swing.acceleration * degree,
      };
    },
  };
}
