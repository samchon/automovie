import type {
  IAutoMovieMotionCycle,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { motionCycleDistance } from "./internal/motionCycleDistance";
import { refuseKernel } from "./internal/refuseKernel";

/**
 * Periodic clocks an entity's plan publishes, for any entity: the engine's
 * owner of `IAutoMovieMotionCycle`.
 *
 * A cycle counts turns as a pure function of film seconds. `prepareFromTime`
 * turns at a constant frequency over a window. `prepareFromDistance` turns once
 * per stride
 * along a speed profile, its stride length a piecewise-linear function of speed
 * as a gait table states it, so its turns are `∫ ds / L(v)`, which every
 * constant-acceleration phase of the profile gives in closed form (a
 * logarithm). A stride length proportional to speed plus a constant is the
 * linear fit gait studies report for walking and trotting animals (Alexander
 * and Jayes, A dynamic similarity hypothesis for the gaits of quadrupedal
 * mammals, J. Zool. 201:135-152, 1983). Others phase-lock to a published cycle
 * instead of re-deriving its timing, and `when` gives the second of any turn,
 * so events such as touchdowns are computed at plan time.
 */
export namespace AutoMovieEngineMotionCycle {
  /**
   * A cycle at a constant frequency over a window.
   *
   * @param props The name, window, frequency, offset and footfall table.
   * @returns The cycle: the offset before `start`, turning at `frequency` until
   *   `end`, then holding; its period is infinite while it holds.
   * @throws {Error} When the frequency is not positive or the end does not
   *   follow the start.
   */
  export function prepareFromTime(
    props: IAutoMovieMotionCycle.ITime,
  ): IAutoMovieMotionCycle.IPlanned {
    const { frequency, start }: IAutoMovieMotionCycle.ITime = props;
    if (frequency <= 0)
      throw new Error(
        `AutoMovieEngineMotionCycle: frequency ${frequency} is not positive`,
      );
    const end: number = props.end ?? Infinity;
    if (end <= start)
      throw new Error(
        `AutoMovieEngineMotionCycle: the end ${end} s does not follow the start ${start} s`,
      );
    const offset: number = props.offset ?? 0;
    const last: number = offset + frequency * (end - start);
    const period: number = 1 / frequency;
    return prepareCycle(props.name, offset, props.footfalls ?? [], {
      turns: (t: number): number =>
        t < start ? offset : offset + frequency * (Math.min(t, end) - start),
      period: (t: number): number =>
        start <= t && t < end ? period : Infinity,
      when: (turns: number): number => {
        if (turns <= offset) return start;
        if (turns > last) return Infinity;
        return start + (turns - offset) / frequency;
      },
    });
  }

  /**
   * A cycle that turns once per stride along a speed profile.
   *
   * @param props The name, profile, stride table, offset and footfall table.
   * @returns The cycle: the offset before the profile's start, then the turns
   *   integrated along it, holding after its end; its period, `L(v) / v`, is
   *   infinite at rest.
   * @throws {Error} When the stride table is empty, a row's length is not
   *   positive or its speed negative, or the speeds do not strictly increase.
   */
  export function prepareFromDistance(
    props: IAutoMovieMotionCycle.IDistance,
  ): IAutoMovieMotionCycle.IPlanned {
    const { profile, strides }: IAutoMovieMotionCycle.IDistance = props;
    const prepared: motionCycleDistance.IPrepared = motionCycleDistance.prepare(
      profile,
      strides,
    );
    const offset: number = props.offset ?? 0;
    const phases: readonly IAutoMovieSpeedProfile.IPhase[] = profile.phases;
    const total: number = prepared.before[phases.length]!;
    const phaseOf: (turns: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        phases.length,
        (phase: number): number => prepared.before[phase + 1]!,
      );
    const turned: (t: number) => number =
      motionCycleDistance.prepareTurns(prepared);
    const length: (speed: number) => number =
      motionCycleDistance.prepareLength(strides);
    return prepareCycle(props.name, offset, props.footfalls ?? [], {
      turns: (t: number): number => offset + turned(t),
      period: (t: number): number => {
        if (t < profile.start) return Infinity;
        const speed: number = profile.at(t).speed;
        return speed === 0 ? Infinity : length(speed) / speed;
      },
      when: (turns: number): number => {
        if (turns <= offset || phases.length === 0) return profile.start;
        const goal: number = turns - offset;
        if (goal > total) return Infinity;
        // The first phase whose accumulated turns reach the goal, then the second inside it by bisection on the monotone turns.
        const phase: IAutoMovieSpeedProfile.IPhase = phases[phaseOf(goal)]!;
        return AutoMovieEngineMath.bracketedBisection(
          (t: number): boolean => turned(t) < goal,
          phase.start,
          phase.end,
          Number.MIN_VALUE,
        );
      },
    });
  }

  /**
   * A cycle whose turns a caller's closed form gives, published with the same
   * phase and completed count as {@link prepareFromTime} and
   * {@link prepareFromDistance}, so every periodic clock reads alike.
   *
   * @param props The name, offset, turns, period, inverse and footfall table;
   *   the turns must be continuous and non-decreasing and `when` their
   *   inverse.
   * @returns The cycle.
   */
  export function prepareFromTurns(
    props: IAutoMovieMotionCycle.ITurns,
  ): IAutoMovieMotionCycle.IPlanned {
    return prepareCycle(props.name, props.offset ?? 0, props.footfalls ?? [], {
      turns: props.turns,
      period: props.period,
      when: props.when,
    });
  }

  /** Legs stepping in a wave along the body. */
  export interface IMetachronal {
    /** The limb pairs, front to back, at least one. */
    pairs: readonly IMetachronalPair[];

    /** The share of a stride each foot is planted, above 0 and under 1. */
    duty: number;

    /** The stride share each pair lands before the one ahead, in [0, 1). */
    lag: number;

    /** The stride share the two sides are apart, in [0, 1); 0.5 when absent. */
    opposition?: number;
  }

  /** One pair's feet. */
  export interface IMetachronalPair {
    /** The left foot's effector; none when absent. */
    left?: string;

    /** The right foot's effector; none when absent. */
    right?: string;
  }

  /** Why a wave is refused. */
  export type MetachronalRefusal = "pairs" | "duty" | "lag";

  /**
   * Times the footfalls of any number of leg pairs as a wave that runs from
   * back to front.
   *
   * Use it for an insect, a spider, a crab or a centipede. A lag of 0.5 gives a
   * hexapod's tripod. For a measured gait use a table's own phases.
   *
   * Skill and seed change nothing here.
   *
   * The hind pair's left foot lands at 0, each pair ahead lands `lag` later,
   * and each right foot `opposition` after its left, all modulo one stride.
   * Every foot stands for `duty`. Two pairs with a lag of 0.5 and an opposition
   * of 0.5 trot; three pairs with the same give the tripod, and a smaller lag
   * the slower wave gaits Wilson's model passes through.
   *
   * Follows Wilson 1966, "Insect walking", Annu. Rev. Entomol. 11:103, for the
   * back-to-front wave, and Cheetah-Software c71c5a1,
   * `user/MIT_Controller/Controllers/convexMPC/Gait.cpp` (`OffsetDurationGait`),
   * MIT, for footfalls as an offset and a duration per foot.
   *
   * @param props The pairs, the duty factor and the lags.
   * @returns The footfalls, front pair first and left before right, or a
   *   refusal: `pairs` (axis `pairs`, or `pairs[i]` with no foot): give one;
   *   `duty` or `lag` (those axes, `lag` also for `opposition`) out of range:
   *   use one in `feasible`.
   */
  export function metachronal(
    props: IMetachronal,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieMotionCycle.IFootfall[]>
    | IAutoMovieEngineRefusal<MetachronalRefusal> {
    const count: number = props.pairs.length;
    if (count === 0)
      return refuseKernel("pairs", "pairs", 0, "give at least one pair", {
        minimum: 1,
        unit: "pairs",
      });
    for (let index: number = 0; index < count; ++index) {
      const pair: IMetachronalPair = props.pairs[index]!;
      if (pair.left === undefined && pair.right === undefined)
        return refuseKernel(
          "pairs",
          `pairs[${index}]`,
          0,
          "give the pair a left or a right foot",
          { minimum: 1, maximum: 2, unit: "feet" },
        );
    }
    if (!(props.duty > 0 && props.duty < 1))
      return refuseKernel(
        "duty",
        "duty",
        props.duty,
        "use a duty factor above 0 and under 1",
        { minimum: 0, maximum: 1, unit: "stride" },
      );
    if (!(props.lag >= 0 && props.lag < 1))
      return refuseKernel(
        "lag",
        "lag",
        props.lag,
        "use a lag from 0 and under 1",
        { minimum: 0, maximum: 1, unit: "stride" },
      );
    const opposition: number = props.opposition ?? 0.5;
    if (!(opposition >= 0 && opposition < 1))
      return refuseKernel(
        "lag",
        "opposition",
        opposition,
        "use an opposition from 0 and under 1",
        { minimum: 0, maximum: 1, unit: "stride" },
      );
    const footfalls: IAutoMovieMotionCycle.IFootfall[] = [];
    props.pairs.forEach((pair: IMetachronalPair, index: number): void => {
      // Wilson's wave runs from the hind pair forward: pair `index` lands
      // (count - 1 - index) lags after the hind pair.
      const left: number = AutoMovieEngineMath.positiveModulo(
        (count - 1 - index) * props.lag,
        1,
      );
      if (pair.left !== undefined)
        footfalls.push({
          effector: pair.left,
          touchdown: left,
          duty: props.duty,
        });
      if (pair.right !== undefined)
        footfalls.push({
          effector: pair.right,
          touchdown: AutoMovieEngineMath.positiveModulo(left + opposition, 1),
          duty: props.duty,
        });
    });
    return { success: true, value: footfalls };
  }
}

/* The parts that differ between the kinds of cycle. */
interface IReader {
  turns: (t: number) => number;
  period: (t: number) => number;
  when: (turns: number) => number;
}

/*
 * The published cycle from its turns: the phase is their fractional part, and
 * the completed cycles count the wraps through 0 since the start.
 */
function prepareCycle(
  name: string,
  offset: number,
  footfalls: readonly IAutoMovieMotionCycle.IFootfall[],
  reader: IReader,
): IAutoMovieMotionCycle.IPlanned {
  const base: number = Math.floor(offset);
  return {
    name,
    turns: reader.turns,
    when: reader.when,
    period: reader.period,
    phase: (t: number): number => {
      const turns: number = reader.turns(t);
      return turns - Math.floor(turns);
    },
    count: (t: number): number => Math.floor(reader.turns(t)) - base,
    footfalls: (): readonly IAutoMovieMotionCycle.IFootfall[] => footfalls,
  };
}
