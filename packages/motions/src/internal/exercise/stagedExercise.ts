import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { exerciseClock } from "./exerciseClock";
import { exerciseLoad } from "./exerciseLoad";
import type { IExerciseLoad } from "./IExerciseLoad";
import type { IExerciseMachine } from "./IExerciseMachine";
import type { IExerciseMove } from "./IExerciseMove";
import { machineParts } from "./machineParts";
import type { repeatedExercise } from "./repeatedExercise";
import { barOnFloor } from "./places/barOnFloor";
import { BETWEEN_SHOULDERS } from "./places/BETWEEN_SHOULDERS";

type Key = IAutoMovieMotionHumanBase.ISupportKey<string>;

/**
 * Repeat one movement whose supports change within a repetition or with the way into the set.
 *
 * It is the clock of {@link exerciseClock} with the windows in which each part bears, the
 * positions passed and the places of a weight. A movement over two feet that stay where they
 * are, and that starts every repetition alike, needs only `repeatedExercise`.
 *
 * @param props The set, its positions and its supports.
 * @returns The play, decided at the last effort.
 */
export function stagedExercise(props: stagedExercise.IProps): IAutoMovieMotionHumanPlay {
  const {
    name, set, lowers, rest, effort, before = [], after = [], out = [], back = [], leaves, entering, leaving, weight,
  } = props;
  const clock = exerciseClock({
    ...set, lowers, before: before.map(phase), after: after.map(phase), out, back,
  });
  const { repetitions, held, closes, first } = clock;
  const inBoth = props.load !== undefined && "grips" in props.load ? props.load : undefined;
  const place = (at: IExerciseMove.Place): IAutoMovieMotionFrameTarget =>
    at === "floor" ? barOnFloor(inBoth?.rests) : at;
  /** The start position is left at `next`; the last one stays with the body unless the set is left. */
  const waits = (at: exerciseClock.IRepetition): boolean =>
    held.rest && (at.next !== closes || set.release !== undefined);
  const load = exerciseLoad(props.load, inBoth === undefined || weight === undefined ? undefined : {
    frame: weight.frame ?? BETWEEN_SHOULDERS,
    keys: [
      { time: first, at: place(weight.starts ?? weight.rest) },
      ...repetitions.flatMap((at): exerciseLoad.IKey[] => {
        const weighed = (list: readonly { name: string; weight?: IExerciseMove.Place }[]): exerciseLoad.IKey[] =>
          list.flatMap((row) => row.weight === undefined ? [] : [{ time: `${row.name}${at.n}`, at: place(row.weight) }]);
        return [
          ...weighed(before.slice(1)),
          ...(before.length === 0 ? [] : [{ time: at.leave, at: place(weight.rest) }]),
          ...weighed(out),
          { time: at.reached, at: place(weight.effort) },
          ...(held.effort ? [{ time: at.turn, at: place(weight.effort) }] : []),
          ...weighed(back), ...weighed(after),
          { time: at.home, at: place(weight.rest) },
          ...(waits(at) ? [{ time: at.next, at: place(weight.rest) }] : []),
        ];
      }),
      ...(set.release === undefined ? [] : [{ time: "end", at: "entered" as const }]),
    ],
  });
  const machine = props.machine === undefined ? undefined
    : machineParts(props.machine, clock, { leaves: set.release !== undefined, elbow: props.elbow });
  const passed = (
    stages: readonly { name: string; at?: stagedExercise.Position | ((n: number) => stagedExercise.IPosition | undefined) }[],
    n: number,
  ): Key[] => stages.flatMap(({ name: time, at }) => {
    const position = typeof at === "function" ? at(n) : at;
    return position === undefined ? [] : [{ time: `${time}${n}`, ...position }];
  });
  const keys: readonly Key[] = [
    ...(set.enter === undefined ? [] : [{ time: "start", posture: "entered" as const, stop: true }]),
    ...(set.enter === undefined || entering === undefined ? [] : [{ time: "entering", ...entering }]),
    { time: first, ...(props.starts ?? rest), stop: true },
    ...repetitions.flatMap((at, i): Key[] => {
      const reached = resolve(effort, i + 1);
      return [
        ...passed(before.slice(1), i + 1),
        ...(before.length === 0 ? [] : [{ time: at.leave, ...(leaves === undefined ? rest : resolve(leaves, i + 1)) }]),
        ...passed(out, i + 1),
        { time: at.reached, ...reached, stop: true },
        ...(held.effort ? [{ time: at.turn, ...reached, stop: true }] : []),
        ...passed(back, i + 1),
        ...passed(after, i + 1),
        { time: at.home, ...rest, stop: true },
        ...(waits(at) ? [{ time: at.next, ...rest, stop: true }] : []),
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
      parts: [...load.parts, ...(machine?.parts ?? [])],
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
          ...(props.flights === undefined ? {} : { flights: repetitions.flatMap((_, i) => props.flights!(i + 1)) }),
          balance: props.balance ?? "static", ends: props.ends,
        }),
        ...load.operands,
      },
      ...(machine === undefined ? {} : { groups: machine.groups }),
    },
  };
}

/** Companion types of {@link stagedExercise}. */
export namespace stagedExercise {
  export type Contact = IAutoMovieMotionHumanBase.ISupportContact<string>;

  /** One flight between two instants. */
  export type Flight = IAutoMovieMotionHumanBase.ISupportFlight<string>;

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

    /** The place of a weight in both hands as it begins; its path runs on when absent. */
    readonly weight?: IExerciseMove.Place;
  }

  /** A position passed on one of the two ways. */
  export type IPassed = exerciseClock.IPassed & {
    /**
     * The position, or none of its own in the repetitions for which it is `undefined`; the
     * ones around it decide when absent.
     */
    readonly at?: Position | ((n: number) => IPosition | undefined);

    /** The place of a weight in both hands here; its path runs on when absent. */
    readonly weight?: IExerciseMove.Place;
  };

  /** The way of a weight held in both hands. */
  export interface IWeight extends IExerciseMove.IWeight {
    /** Its place as the first repetition starts; `rest` when absent. */
    readonly starts?: IExerciseMove.Place;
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

    /**
     * The position the first repetition starts from instead, when the set does not begin
     * where a repetition ends; `rest` when absent.
     */
    readonly starts?: IPosition;

    /** The position each repetition reaches. */
    readonly effort: Position;

    /** What comes ahead of the way out; nothing when absent. */
    readonly before?: readonly IStage[];

    /** The positions passed on the way out, in order; none when absent. */
    readonly out?: readonly IPassed[];

    /** The positions passed on the way back, in order; none when absent. */
    readonly back?: readonly IPassed[];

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

    /** The flights of repetition `n`; the body never leaves its supports when absent. */
    flights?(n: number): Flight | readonly Flight[];

    /** A weight the performer already holds; none when absent. */
    readonly load?: IExerciseLoad;

    /** The way of a weight held in both hands; it rides the hands when absent. */
    readonly weight?: IWeight;

    /** The machine that moves along, for a set with an `enter`; none when absent. */
    readonly machine?: IExerciseMachine;

    /** Where each elbow bends while the hands hold the machine; as it was entered when absent. */
    readonly elbow?: machineParts.ISet["elbow"];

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
