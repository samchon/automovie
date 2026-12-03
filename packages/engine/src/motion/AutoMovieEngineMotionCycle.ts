import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { motionCycleDistance } from "./internal/motionCycleDistance";
import { refuseKernel } from "./internal/refuseKernel";

/** Periodic clocks with inverse reads for timing events during preparation. */
export namespace AutoMovieEngineMotionCycle {
  /**
   * Prepare a constant-frequency cycle on the caller's clock.
   *
   * The period is infinite outside [start, end).
   *
   * @throws {Error} If the frequency is nonpositive or end does not follow start.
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
      period: (t: number): number => start <= t && t < end ? period : Infinity,
      when: (turns: number): number => {
        if (turns <= offset) return start;
        if (turns > last) return Infinity;
        if (turns === last) return end;
        return start + (turns - offset) / frequency;
      },
    });
  }

  /**
   * Prepare one turn per stride on the speed profile's clock.
   *
   * Integrate `ds / L(v)` over each affine stride-length interval. The stride
   * model follows Alexander and Jayes (J. Zool. 201:135–152, 1983).
   * The period is infinite at rest and outside the profile.
   * Read `periodAtEnd` to continue a moving profile beyond its end.
   *
   * @throws {Error} If the table is empty, speeds are negative or fail to
   * increase, or a stride length is nonpositive.
   */
  export function prepareFromDistance(
    props: IAutoMovieMotionCycle.IDistance,
  ): IAutoMovieMotionCycle.IPlannedDistance {
    const { profile, strides }: IAutoMovieMotionCycle.IDistance = props;
    const prepared: motionCycleDistance.IPrepared = motionCycleDistance.prepare(
      profile,
      strides,
    );
    const offset: number = props.offset ?? 0;
    const { phases, length }: motionCycleDistance.IPrepared = prepared;
    const { start, end, at }: IAutoMovieSpeedProfile.IProfile = profile;
    const last: number = offset + prepared.total;
    const limits: readonly number[] = phases.map(
      (phase: motionCycleDistance.IPhase): number => offset + phase.after,
    );
    const phaseOf: (turns: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        phases.length,
        (phase: number): number => limits[phase]!,
      );
    const turned: (t: number) => number =
      motionCycleDistance.prepareTurns(prepared);
    function periodAt(t: number): number {
      const speed: number = at(t).speed;
      return speed === 0 ? Infinity : length(speed) / speed;
    }
    const cycle: IAutoMovieMotionCycle.IPlanned = prepareCycle(
      props.name,
      offset,
      props.footfalls ?? [],
      {
        turns: (t: number): number => offset + turned(t),
        period: (t: number): number =>
          t < start || t >= end ? Infinity : periodAt(t),
        when: (turns: number): number => {
          if (turns <= offset) return start;
          if (turns > last) return Infinity;
          const index: number = phaseOf(turns);
          const phase: motionCycleDistance.IPhase = phases[index]!;
          if (turns === limits[index]) return phase.end;
          return AutoMovieEngineMath.bracketedBisection(
            (t: number): boolean =>
              offset + (phase.before + phase.turns(t - phase.start)) < turns,
            phase.start,
            phase.end,
            Number.MIN_VALUE,
          );
        },
      },
    );
    return {
      ...cycle,
      periodAtEnd(): number {
        return end > start ? periodAt(end) : Infinity;
      },
    };
  }

  /**
   * Publish a caller's clock with fractional phase and completed wraps.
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
    /** The limb pairs, front to back, at least one. Each effector occurs once. */
    pairs: readonly IMetachronalPair[];

    /** The share of a stride each foot is planted, above 0 and under 1. */
    duty: number;

    /** The stride share each pair lands before the one ahead, in [0, 1). */
    lag: number;

    /** The stride share the two sides are apart, in [0, 1); 0.5 when absent. */
    opposition?: number;
  }

  /** One pair's feet, with at least one side present. */
  export interface IMetachronalPair {
    /** The left foot's effector; none when absent. */
    left?: string;

    /** The right foot's effector; none when absent. */
    right?: string;
  }

  /** Why a wave is refused. */
  export type MetachronalRefusal = "pairs" | "duty" | "lag";

  /**
   * Author a metachronal footfall table from hind pair to front.
   *
   * The nominal hind-left touchdown is at phase 0, even if that foot is
   * absent. Each pair ahead lands one lag later. Each right foot follows its
   * pair's left phase by opposition, modulo one stride. With a duty, lag and
   * opposition of 0.5, three complete pairs form alternating tripods and
   * four form alternating tetrapods.
   *
   * Wave order follows Wilson (Annu. Rev. Entomol. 11:103, 1966). Footfalls
   * follow Cheetah-Software c71c5a138d3e,
   * `user/MIT_Controller/Controllers/convexMPC/Gait.cpp` (`OffsetDurationGait`).
   *
   * @returns One footfall per effector, front first and left before right,
   * or a refusal for an empty list or pair, a repeated effector, or a
   * duty, lag or opposition outside its stated range.
   */
  export function metachronal(
    props: IMetachronal,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionCycle.IFootfall[]>
    | IAutoMovieEngineRefusal<MetachronalRefusal> {
    const count: number = props.pairs.length;
    if (count === 0)
      return refuseKernel("pairs", "pairs", 0, "give at least one pair", {
        minimum: 1,
        unit: "pairs",
      });
    const effectors: Set<string> = new Set();
    const sides: readonly ["left", "right"] = ["left", "right"];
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
      for (const side of sides) {
        const effector: string | undefined = pair[side];
        if (effector === undefined) continue;
        if (effectors.has(effector))
          return refuseKernel(
            "pairs",
            `pairs[${index}].${side}`,
            2,
            `use a distinct effector instead of repeating ${effector}`,
            { maximum: 1, unit: "occurrences" },
          );
        effectors.add(effector);
      }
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
