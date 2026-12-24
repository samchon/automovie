import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { IExerciseMove } from "./IExerciseMove";

type Arm = IAutoMovieMotionHumanPartReachArm<string>["props"];
type Goal = IAutoMovieMotionHumanReach.IStage<string> & { type: "goal" };

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Bring the hands of an exercise to their places in every repetition.
 *
 * Hands whose place never changes stay there through the set. Hands with a place at the
 * effort alone go there and come back within each repetition.
 *
 * @param hands The places at both positions.
 * @param side The side that works.
 * @param clock The instants of one repetition and of the set.
 * @returns One operation for the hands that have a place, or none.
 */
export function exerciseArms(
  hands: IExerciseMove.IHands,
  side: AutoMovieHumanSide,
  clock: exerciseArms.IClock,
): readonly IAutoMovieMotionHumanOperand<string>[] {
  const { opens, closes, start, reached, leave, back, next } = clock;
  const efforts = hands.effort(side);
  const rests = hands.rest?.(side);
  const list = SIDES.flatMap((arm): Arm[] => {
    const place = efforts[arm];
    if (place === undefined) return [];
    const shape: Arm["shape"] = place.surface === "palm" ? "flat" : "fist";
    const effort: Goal = { ...goal(arm, place), start: reached, ...(leave === reached ? {} : { end: leave }) };
    const rest = rests?.[arm];
    if (rest === undefined)
      return [{ side: arm, shape, start, stages: [effort], back }];
    const from = goal(arm, rest);
    return [{
      side: arm, shape, start: "start",
      stages: hands.rest === hands.effort ? [{ ...from, start: opens, end: closes }] : [
        // Without a pause one repetition ends where the next begins, at one goal.
        { ...from, start: next === back ? opens : start },
        effort,
        { ...from, start: back, ...(next === back ? {} : { end: next }) },
      ],
      ...(closes === "end" ? {} : { back: "end" }),
    }];
  });
  const [first, second] = list;
  if (first === undefined) return [];
  return [
    second === undefined
      ? AutoMovieMotionHumanReach.arm(first)
      : AutoMovieMotionHumanReach.both({ left: first, right: second }),
  ];
}

/** Companion types of {@link exerciseArms}. */
export namespace exerciseArms {
  /** Instants of the clock the hands follow. */
  export interface IClock {
    /** The set's start position is taken. */
    readonly opens: string;

    /** The set's start position is left; `end` when the body keeps it. */
    readonly closes: string;

    /** A repetition leaves its start position. */
    readonly start: string;

    /** The effort is reached. */
    readonly reached: string;

    /** The effort is left; `reached` when it is not held. */
    readonly leave: string;

    /** The start position is reached again. */
    readonly back: string;

    /** The next repetition begins; `back` when there is no pause between them. */
    readonly next: string;
  }
}

function goal(
  side: AutoMovieHumanSide,
  { at, surface, touch }: IExerciseMove.IHand,
): Omit<Goal, "start" | "end"> {
  return {
    type: "goal",
    goal: {
      effector: { type: "hand", side, surface },
      target: at,
      align: touch === undefined ? "frame" : "contact",
    },
    ...(touch === undefined ? {} : { touch }),
  };
}
