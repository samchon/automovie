import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { IExerciseLoad } from "./IExerciseLoad";
import type { IExerciseMove } from "./IExerciseMove";
import { exerciseArms } from "./exerciseArms";
import { exerciseLoad } from "./exerciseLoad";
import { BETWEEN_SHOULDERS } from "./places/BETWEEN_SHOULDERS";
import { barOnFloor } from "./places/barOnFloor";

type Key = IAutoMovieMotionHumanBase.ISupportKey<string>;
type Contact = IAutoMovieMotionHumanBase.ISupportContact<string>;
type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Repeat one movement over the feet that bear it.
 *
 * @param props The movement, the side that works, the count and the seconds.
 * @returns The play. Repetition `n` goes down from `eccentricStart<n>` to `bottom<n>` and up
 *   from `concentricStart<n>` to `top<n>`. A movement that lifts first goes up first.
 */
export function repeatedExercise(
  props: repeatedExercise.IProps,
): IAutoMovieMotionHumanPlay {
  const { name, move, side, count, tempo, pause, enter, release, load, manner } = props;
  const mirror = side === "left" ? { mirrored: true as const } : {};
  const lifting: boolean = move.lowers === "back";
  const down = {
    leaves: "eccentricStart",
    arrives: "bottom",
    seconds: tempo.eccentricDuration,
    passed: "falling",
    held: tempo.bottomPauseDuration,
  } as const;
  const up = {
    leaves: "concentricStart",
    arrives: "top",
    seconds: tempo.concentricDuration,
    passed: "rising",
    held: pause,
  } as const;
  const [go, come] = lifting ? [up, down] : [down, up];
  /** The start position is taken here, and left for the stand here. */
  const opens: string = enter === undefined ? "start" : `${go.leaves}1`;
  const closes: string = release === undefined ? "end" : "release";
  const out = passed(go.passed, move.out);
  const back = passed(come.passed, move.back);
  const rest = { posture: move.rest, ...mirror, stop: true } as const;
  const effort = { posture: move.effort, ...mirror, stop: true } as const;
  const waypoint = ({ time, shape }: IWaypoint): Key => ({
    time,
    posture: shape,
    ...mirror,
    stop: false,
  });
  const cut = [
    {
      window: { start: "relax", end: 1 },
      kind: "inertialize",
      entry: 0,
      keep: ["stanceFoot"],
    },
  ] as const;
  const inBoth: boolean = load !== undefined && "grips" in load;
  const place = (at: IExerciseMove.Place): IAutoMovieMotionFrameTarget =>
    at === "floor"
      ? barOnFloor(
          load !== undefined && "grips" in load ? load.rests : undefined,
        )
      : at;
  const weightAt = ({ time, weight }: IWaypoint): exerciseLoad.IKey[] =>
    weight === undefined ? [] : [{ time, at: place(weight) }];
  const held = exerciseLoad(load, inBoth && move.weight !== undefined ? {
    frame: move.weight.frame ?? BETWEEN_SHOULDERS,
    keys: [
      { time: come.held === 0 ? opens : go.leaves, at: place(move.weight.rest) },
      ...out.flatMap(weightAt),
      { time: go.arrives, at: place(move.weight.effort) },
      ...(go.held === 0 ? [] : [{ time: come.leaves, at: place(move.weight.effort) }]),
      ...back.flatMap(weightAt),
      { time: come.arrives, at: place(move.weight.rest) },
      ...(release === undefined ? [] : [
        ...(come.held === 0 ? [] : [{ time: "release", at: place(move.weight.rest) }]),
        { time: "end", at: "entered" as const },
      ]),
    ],
  } : undefined);
  return {
    name,
    law: {
      type: "human", timing: { type: "input" },
      base: { type: "input", name: "stance", operation: "support" },
      parts: [
        { type: "inputs", name: "arms", over: ["base"], chained: true },
        ...held.parts,
      ],
      policy: {
        decisive: `${go.arrives}${count}`,
        interrupts: { stand: cut, walk: cut, workout: cut, exercise: cut },
      },
    },
    binding: {
      cycle: { count, first: go.leaves, last: come.arrives, boundary: "next" },
      timing: {
        phases: [
          ...(enter === undefined ? [] : [{ name: "prepare", length: enter }]),
          ...split(go.leaves, go.seconds, out),
          { name: go.arrives, length: go.held, still: true },
          ...split(come.leaves, come.seconds, back),
          { name: come.arrives, length: come.held, still: true },
          ...(release === undefined ? [] : [{ name: "release", length: release }]),
        ],
        names: { start: "enter", eccentricStart: "lower", concentricStart: "rise", end: "relax" },
        ...(manner === undefined ? {} : { manner }),
      },
      operands: {
        stance: AutoMovieMotionHumanBase.support<string>({
          contacts: SIDES.flatMap((leg) =>
            contacts(leg, leg === side ? move.lifts : undefined, move.bears ?? "sole", {
              enter, release, opens, come: come.arrives, pause: come.held,
            })),
          keys: [
            ...(enter === undefined ? [] : [{ time: "start", posture: "entered" as const, stop: true }]),
            { time: come.held === 0 ? opens : go.leaves, ...rest },
            ...out.map(waypoint),
            { time: go.arrives, ...effort },
            ...(go.held === 0 ? [] : [{ time: come.leaves, ...effort }]),
            ...back.map(waypoint),
            { time: come.arrives, ...rest },
            ...(release === undefined ? [] : [
              ...(come.held === 0 ? [] : [{ time: "release", ...rest }]),
              { time: "end", posture: "entered" as const, stop: true },
            ]),
          ],
          ends: "standing",
        }),
        ...held.operands,
      },
      groups: {
        // Hands that share a weight are where it is.
        arms: move.hands === undefined || inBoth ? [] : exerciseArms(move.hands, side, {
          opens, closes,
          start: go.leaves, reached: go.arrives,
          leave: go.held === 0 ? go.arrives : come.leaves,
          back: come.arrives, next: come.held === 0 ? come.arrives : "next",
        }),
      },
    },
  };
}

/** Companion types of {@link repeatedExercise}. */
export namespace repeatedExercise {
  /** The count and the seconds of a set. */
  export interface IRepetition {
    /**
     * Whole repetitions.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /** Seconds of the way down, at the lowest position and of the way up. */
    tempo: IAutoMovieMotionHumanExercise.ITempo;

    /**
     * Seconds at the highest position of each repetition.
     *
     * @minimum 0
     */
    pause: number;

    /**
     * Seconds to take the start position from the entered stand. The body is already in it
     * when absent.
     *
     * @exclusiveMinimum 0
     */
    enter?: number;

    /**
     * Seconds from the last repetition back to the entered stand. The body stays in the
     * start position when absent.
     *
     * @exclusiveMinimum 0
     */
    release?: number;

    /** The quality of the whole set; none when absent. */
    manner?: IAutoMovieMotionManner;
  }

  export interface IProps extends IRepetition {
    /** The name of the play. */
    name: string;

    /** The movement, stated for the right side. */
    move: IExerciseMove;

    /** The side that works. */
    side: AutoMovieHumanSide;

    /**
     * A weight the performer already holds; none when absent. A weight in both hands with a
     * way of its own is taken to its first place over `enter`.
     */
    load?: IExerciseLoad;
  }
}

/** A position passed, at its own instant. */
interface IWaypoint extends IExerciseMove.IPassed {
  time: string;
}

function passed(
  name: string,
  list: readonly IExerciseMove.IPassed[] = [],
): readonly IWaypoint[] {
  return list.map((row, i) => ({ ...row, time: `${name}${i + 1}Passed` }));
}

/** One way of a repetition, divided where it passes a position. */
function split(
  name: string,
  seconds: number,
  waypoints: readonly IWaypoint[],
): readonly Phase[] {
  return [{ time: name, at: 0 }, ...waypoints].map(
    ({ time, at }, i): Phase => ({
      name: time,
      length: waypoints.length === 0
        ? seconds
        : { type: "part", of: seconds, share: (waypoints[i]?.at ?? 1) - at },
    }),
  );
}

/** The windows in which one foot bears. */
function contacts(
  leg: AutoMovieHumanSide,
  lifts: IExerciseMove["lifts"],
  point: "sole" | "ball",
  { enter, release, opens, come, pause }: Pick<repeatedExercise.IProps, "enter" | "release" | "pause"> & {
    opens: string;
    come: string;
  },
): readonly Contact[] {
  const effector: Contact["effector"] = { type: "foot", side: leg, point };
  if (lifts === undefined) return [{ effector }];
  return [
    ...(enter === undefined ? [] : [{ effector, start: "start", end: opens }]),
    ...(lifts === "lands" && pause > 0 ? [{ effector, start: come, end: "next" }] : []),
    ...(release === undefined ? [] : [{ effector, start: lifts === "lands" ? "release" : "end" }]),
  ];
}
