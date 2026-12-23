import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { exerciseClock } from "./exerciseClock";
import { exerciseLoad } from "./exerciseLoad";
import type { IExerciseLoad } from "./IExerciseLoad";
import type { repeatedExercise } from "./repeatedExercise";

type Key = IAutoMovieMotionHumanBase.ISupportKey<string>;

/**
 * Repeat one movement whose supports change within a repetition or with the way into the set.
 *
 * It is the clock of {@link exerciseClock} with the windows in which each part bears and the
 * positions passed. A movement over two feet that stay where they are needs no such windows.
 *
 * @param props The set, its positions and its supports.
 * @returns The play, decided at the last effort.
 */
export function stagedExercise(props: stagedExercise.IProps): IAutoMovieMotionHumanPlay {
  const { name, set, lowers, rest, effort, before = [], after = [], leaves, entering, leaving } = props;
  const clock = exerciseClock({
    ...set, lowers, before: before.map(phase), after: after.map(phase),
  });
  const { repetitions, held, closes, first } = clock;
  const load = exerciseLoad(props.load, props.weight?.(clock));
  const passed = (stages: readonly stagedExercise.IStage[], n: number): Key[] =>
    stages.flatMap(({ name: time, at }) => at === undefined ? [] : [{ time: `${time}${n}`, ...resolve(at, n) }]);
  const keys: readonly Key[] = [
    ...(set.enter === undefined ? [] : [{ time: "start", posture: "entered" as const, stop: true }]),
    ...(set.enter === undefined || entering === undefined ? [] : [{ time: "entering", ...entering }]),
    { time: first, ...rest, stop: true },
    ...repetitions.flatMap((at, i): Key[] => {
      const reached = resolve(effort, i + 1);
      return [
        ...passed(before.slice(1), i + 1),
        ...(before.length === 0 ? [] : [{ time: at.leave, ...(leaves === undefined ? rest : resolve(leaves, i + 1)) }]),
        { time: at.reached, ...reached, stop: true },
        ...(held.effort ? [{ time: at.turn, ...reached, stop: true }] : []),
        ...passed(after, i + 1),
        { time: at.home, ...rest, stop: true },
        // The last start position is left with the set; one without a pause is left at once.
        ...(held.rest && (at.next !== closes || set.release !== undefined) ? [{ time: at.next, ...rest, stop: true }] : []),
      ];
    }),
    ...(set.release === undefined || leaving === undefined ? [] : [{ time: "leaving", ...leaving }]),
    ...(set.release === undefined ? [] : [{ time: "end", posture: "entered" as const, stop: true }]),
  ];
  const cut = [{
    window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, keep: ["stanceFoot"],
  }] as const;
  return {
    name,
    law: {
      type: "human", timing: { type: "input" },
      base: { type: "input", name: "stance", operation: "support" },
      parts: load.parts,
      policy: {
        decisive: clock.decisive,
        interrupts: props.ends === "standing" ? { stand: cut, walk: cut, workout: cut, exercise: cut } : {},
      },
    },
    binding: {
      timing: {
        phases: clock.phases, names: clock.names,
        ...(set.manner === undefined ? {} : { manner: set.manner }),
      },
      operands: {
        stance: AutoMovieMotionHumanBase.supportOnClock<string>({
          contacts: props.contacts(clock), keys,
          ...(props.flights === undefined ? {} : { flights: repetitions.map((_, i) => props.flights!(i + 1)) }),
          balance: props.balance ?? "static", ends: props.ends,
        }),
        ...load.operands,
      },
    },
  };
}

/** Companion types of {@link stagedExercise}. */
export namespace stagedExercise {
  export type Contact = IAutoMovieMotionHumanBase.ISupportContact<string>;

  /** A position, reached with or without a stop. */
  export type IPosition = Pick<Key, "posture" | "mirrored" | "stop">;

  /** One position for every repetition, or the one of repetition `n`. */
  export type Position = IPosition | ((n: number) => IPosition);

  /** One part of a repetition beside its two ways, such as a step or a flight. */
  export interface IStage {
    /** The name of its first instant, before the number of the repetition. */
    readonly name: string;

    /** Its seconds. */
    readonly length: IAutoMovieMotionHumanPhases.Length;

    /** The position as it begins; the ones around it decide when absent. */
    readonly at?: Position;

    /** Its seconds keep to the clock of a flight; the manner varies them when absent. */
    readonly fixed?: true;
  }

  export interface IProps {
    /** The name of the play. */
    readonly name: string;

    /** The count and the seconds. */
    readonly set: repeatedExercise.IRepetition;

    /** Which way of a repetition lowers the body or the weight. */
    readonly lowers: "out" | "back";

    /** The position each repetition starts from and comes back to. */
    readonly rest: IPosition;

    /** The position each repetition reaches. */
    readonly effort: Position;

    /** What comes ahead of the way out; nothing when absent. */
    readonly before?: readonly IStage[];

    /** The position after `before`, as the way out begins; the start position when absent. */
    readonly leaves?: Position;

    /** What comes between the way back and the start position; nothing when absent. */
    readonly after?: readonly IStage[];

    /** The position halfway into the set; the ones around it decide when absent. */
    readonly entering?: IPosition;

    /** The position halfway out of the set; the ones around it decide when absent. */
    readonly leaving?: IPosition;

    /** The windows in which each part bears. */
    contacts(clock: exerciseClock.IClock): readonly Contact[];

    /** The flight of repetition `n`; the body never leaves its supports when absent. */
    flights?(n: number): IAutoMovieMotionHumanBase.ISupportFlight<string>;

    /** A weight the performer already holds; none when absent. */
    readonly load?: IExerciseLoad;

    /** The way of a weight held in both hands; it rides the hands when absent. */
    weight?(clock: exerciseClock.IClock): exerciseLoad.IPath;

    /** Whether the centre of mass stays over the supports; `static` when absent. */
    readonly balance?: "static" | "free";

    /** The base the set ends on. */
    readonly ends: IAutoMovieMotionHumanBase.Kind;
  }
}

function phase({ name, length, fixed }: stagedExercise.IStage): IAutoMovieMotionHumanPhases.IPhase<string> {
  return { name, length, ...(fixed === undefined ? {} : { fixed }) };
}

function resolve(position: stagedExercise.Position, n: number): stagedExercise.IPosition {
  return typeof position === "function" ? position(n) : position;
}
