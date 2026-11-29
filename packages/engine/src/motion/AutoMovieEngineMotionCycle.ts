import type {
  IAutoMovieMotionCycle,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import { bracketedBisection } from "../math/internal/bracketedBisection";
import { motionCycleDistance } from "./internal/motionCycleDistance";

/**
 * Periodic clocks an entity's plan publishes, for any entity: the engine's
 * owner of `IAutoMovieMotionCycle`.
 *
 * A cycle counts turns as a pure function of film seconds. `fromTime` turns at
 * a constant frequency over a window. `fromDistance` turns once per stride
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
  export function fromTime(
    props: IAutoMovieMotionCycle.ITime,
  ): IAutoMovieMotionCycle.IPlanned {
    if (props.frequency <= 0)
      throw new Error(
        `AutoMovieEngineMotionCycle: frequency ${props.frequency} is not positive`,
      );
    const end: number = props.end ?? Infinity;
    if (end <= props.start)
      throw new Error(
        `AutoMovieEngineMotionCycle: the end ${end} s does not follow the start ${props.start} s`,
      );
    const offset: number = props.offset ?? 0;
    const last: number = offset + props.frequency * (end - props.start);
    function turns(seconds: number): number {
      if (seconds <= props.start) return offset;
      return offset + props.frequency * (Math.min(seconds, end) - props.start);
    }
    return assemble(props.name, offset, props.footfalls ?? [], {
      turns,
      period: (seconds: number): number =>
        seconds < props.start || seconds > end ? Infinity : 1 / props.frequency,
      when: (target: number): number => {
        if (target <= offset) return props.start;
        if (target > last) return Infinity;
        return props.start + (target - offset) / props.frequency;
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
  export function fromDistance(
    props: IAutoMovieMotionCycle.IDistance,
  ): IAutoMovieMotionCycle.IPlanned {
    const prepared: motionCycleDistance.IPrepared = motionCycleDistance.prepare(
      props.profile,
      props.strides,
    );
    const offset: number = props.offset ?? 0;
    const phases: readonly IAutoMovieSpeedProfile.IPhase[] =
      props.profile.phases;
    function turns(seconds: number): number {
      return offset + motionCycleDistance.turns(prepared, seconds);
    }
    return assemble(props.name, offset, props.footfalls ?? [], {
      turns,
      period: (seconds: number): number => {
        if (seconds < props.profile.start) return Infinity;
        const speed: number = props.profile.at(seconds).speed;
        return speed === 0
          ? Infinity
          : motionCycleDistance.length(props.strides, speed) / speed;
      },
      when: (target: number): number => {
        if (target <= offset || phases.length === 0) return props.profile.start;
        const goal: number = target - offset;
        if (goal > prepared.before[phases.length]!) return Infinity;
        // The first phase whose accumulated turns reach the goal, then the second inside it by bisection on the monotone turns.
        let index: number = 0;
        while (prepared.before[index + 1]! < goal) index++;
        const phase: IAutoMovieSpeedProfile.IPhase = phases[index]!;
        return bracketedBisection(
          (seconds: number): boolean =>
            motionCycleDistance.turns(prepared, seconds) < goal,
          phase.start,
          phase.end,
          Number.MIN_VALUE,
        );
      },
    });
  }

  /**
   * A cycle whose turns a caller's closed form gives, published with the same
   * phase and completed count as {@link fromTime} and {@link fromDistance}, so
   * every periodic clock reads alike.
   *
   * @param props The name, offset, turns, period, inverse and footfall table;
   *   the turns must be continuous and non-decreasing and `when` their
   *   inverse.
   * @returns The cycle.
   */
  export function fromTurns(
    props: IAutoMovieMotionCycle.ITurns,
  ): IAutoMovieMotionCycle.IPlanned {
    return assemble(props.name, props.offset ?? 0, props.footfalls ?? [], {
      turns: props.turns,
      period: props.period,
      when: props.when,
    });
  }
}

/* The parts that differ between the kinds of cycle. */
interface IReader {
  turns: (seconds: number) => number;
  period: (seconds: number) => number;
  when: (turns: number) => number;
}

/*
 * The published cycle from its turns: the phase is their fractional part, and
 * the completed cycles count the wraps through 0 since the start.
 */
function assemble(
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
    phase: (seconds: number): number => {
      const turns: number = reader.turns(seconds);
      return turns - Math.floor(turns);
    },
    count: (seconds: number): number =>
      Math.floor(reader.turns(seconds)) - base,
    footfalls: (): readonly IAutoMovieMotionCycle.IFootfall[] => footfalls,
  };
}
