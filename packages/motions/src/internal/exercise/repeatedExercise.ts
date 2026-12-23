import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { exerciseArms } from "./exerciseArms";
import type { IExerciseMove } from "./IExerciseMove";

type Key = IAutoMovieMotionHumanBase.ISupportKey<string>;
type Contact = IAutoMovieMotionHumanBase.ISupportContact<string>;
type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Repeat one movement over the feet that bear it.
 *
 * @param props The movement, the side that works, the count and the seconds.
 * @returns The play. Repetition `n` leaves its start at `eccentricStart<n>`, stands in the
 *   effort from `bottom<n>` to `concentricStart<n>` and is back at `top<n>`.
 */
export function repeatedExercise(props: repeatedExercise.IProps): IAutoMovieMotionHumanPlay {
  const { name, move, side, count, tempo, pause, enter, release, load, manner } = props;
  const mirror = side === "left" ? { mirrored: true as const } : {};
  /** The start position is taken here, and left for the stand here. */
  const opens: string = enter === undefined ? "start" : "eccentricStart1";
  const closes: string = release === undefined ? "end" : "release";
  const out = passed("rising", move.out);
  const back = passed("falling", move.back);
  const rest = { posture: move.rest, ...mirror, stop: true } as const;
  const effort = { posture: move.effort, ...mirror, stop: true } as const;
  const waypoint = ({ time, shape }: IWaypoint): Key => ({ time, posture: shape, ...mirror, stop: false });
  const cut = [{
    window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, keep: ["stanceFoot"],
  }] as const;
  return {
    name,
    law: {
      type: "human", timing: { type: "input" },
      base: { type: "input", name: "stance", operation: "support" },
      parts: [
        { type: "inputs", name: "arms", over: ["base"], chained: true },
        ...(load === undefined ? [] : [
          { type: "input" as const, name: "weight", operation: "custodyCarry" as const, over: ["base"] },
        ]),
      ],
      policy: {
        decisive: `bottom${count}`,
        interrupts: { stand: cut, walk: cut, workout: cut, exercise: cut },
      },
    },
    binding: {
      cycle: { count, first: "eccentricStart", last: "top", boundary: "next" },
      timing: {
        phases: [
          ...(enter === undefined ? [] : [{ name: "prepare", length: enter }]),
          ...split("eccentricStart", tempo.eccentricDuration, out),
          { name: "bottom", length: tempo.bottomPauseDuration, still: true },
          ...split("concentricStart", tempo.concentricDuration, back),
          { name: "top", length: pause, still: true },
          ...(release === undefined ? [] : [{ name: "release", length: release }]),
        ],
        names: { start: "enter", eccentricStart: "lower", concentricStart: "rise", end: "relax" },
        ...(manner === undefined ? {} : { manner }),
      },
      operands: {
        stance: AutoMovieMotionHumanBase.support<string>({
          contacts: SIDES.flatMap((leg) =>
            contacts(leg, leg === side ? move.lifts : undefined, move.bears ?? "sole", props)),
          keys: [
            ...(enter === undefined ? [] : [{ time: "start", posture: "entered" as const, stop: true }]),
            { time: pause === 0 ? opens : "eccentricStart", ...rest },
            ...out.map(waypoint),
            { time: "bottom", ...effort },
            ...(tempo.bottomPauseDuration === 0 ? [] : [{ time: "concentricStart", ...effort }]),
            ...back.map(waypoint),
            { time: "top", ...rest },
            ...(release === undefined ? [] : [
              ...(pause === 0 ? [] : [{ time: "release", ...rest }]),
              { time: "end", posture: "entered" as const, stop: true },
            ]),
          ],
          ends: "standing",
        }),
        ...(load === undefined ? {} : {
          weight: AutoMovieMotionHumanCustody.prepareCarry({
            prop: load.prop, sides: [load.hand], start: "start", end: "end",
          }),
        }),
      },
      groups: {
        arms: move.hands === undefined ? [] : exerciseArms(move.hands, side, {
          opens, closes,
          start: "eccentricStart", reached: "bottom",
          leave: tempo.bottomPauseDuration === 0 ? "bottom" : "concentricStart",
          back: "top", next: pause === 0 ? "top" : "next",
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

    /** Seconds to the effort, in it and back. */
    tempo: IAutoMovieMotionHumanExercise.ITempo;

    /**
     * Seconds in the start position after each repetition.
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

    /** A weight already in one hand; none when absent. */
    load?: { prop: string; hand: AutoMovieHumanSide };
  }
}

/** A position passed, at its own instant. */
interface IWaypoint extends IExerciseMove.IPassed {
  time: string;
}

function passed(name: string, list: readonly IExerciseMove.IPassed[] = []): readonly IWaypoint[] {
  return list.map((row, i) => ({ ...row, time: `${name}${i + 1}Passed` }));
}

/** One way of a repetition, divided where it passes a position. */
function split(name: string, seconds: number, waypoints: readonly IWaypoint[]): readonly Phase[] {
  return [{ time: name, at: 0 }, ...waypoints].map(({ time, at }, i): Phase => ({
    name: time,
    length: waypoints.length === 0
      ? seconds
      : { type: "part", of: seconds, share: (waypoints[i]?.at ?? 1) - at },
  }));
}

/** The windows in which one foot bears. */
function contacts(
  leg: AutoMovieHumanSide,
  lifts: IExerciseMove["lifts"],
  point: "sole" | "ball",
  { enter, release, pause }: Pick<repeatedExercise.IProps, "enter" | "release" | "pause">,
): readonly Contact[] {
  const effector: Contact["effector"] = { type: "foot", side: leg, point };
  if (lifts === undefined) return [{ effector }];
  return [
    ...(enter === undefined ? [] : [{ effector, start: "start", end: "eccentricStart1" }]),
    ...(lifts === "lands" && pause > 0 ? [{ effector, start: "top", end: "next" }] : []),
    ...(release === undefined ? [] : [{ effector, start: lifts === "lands" ? "release" : "end" }]),
  ];
}
