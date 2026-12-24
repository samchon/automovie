import type {
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanFidget } from "../../primitives/human/authoring/state/AutoMovieMotionHumanFidget";
import { pacedSwings } from "../carriage/pacedSwings";
import type { IIdle } from "./IIdle";

/**
 * What a gesture or a held prop may take from somebody who only passes the time.
 *
 * @todo Waits for actions that share a body by the joints and contacts each of them uses. Then
 *   this list and the row of interruptions go.
 */
const YIELDED = [
  "head",
  "leftHand",
  "rightHand",
  "leftArm",
  "rightArm",
  "trunkTurn",
] as const;

/**
 * Pass the time in a bearing over a base that stays.
 *
 * The bearing is there from `carried` to `carriedEnd`. Another action may cut in at
 * any instant, and the bearing then goes in the seconds of its `release`.
 */
export function idlePlay(props: idlePlay.IProps): IAutoMovieMotionHumanPlay {
  const { name, base, besides = [], names = {}, manner } = props;
  const { hold, habits = [], rounds = 1, swings = [], ...bearing } = props.idle;
  const { clock, operations } = AutoMovieMotionHumanFidget.over({
    ...bearing, length: hold,
    habits: Array.from({ length: rounds }, (_, round) =>
      habits.map((habit) => round === 0 ? habit : { ...habit, name: `${habit.name}${round + 1}` })).flat(),
    swings: pacedSwings(swings, hold - bearing.settle - bearing.release),
  });
  return {
    name,
    law: {
      type: "human",
      timing: { type: "input" },
      base: base.type === "entered"
        ? base
        : { type: "input", name: "support", operation: base.type },
      parts: [{ type: "inputs", name: "life", over: ["base"] }],
      policy: {
        decisive: "carried",
        yields: YIELDED,
        interrupts: {
          any: [
            {
              window: { start: 0, end: 1 },
              kind: "inertialize",
              entry: 0,
              blend: bearing.release,
            },
          ],
        },
      },
    },
    binding: {
      timing: {
        ...clock,
        names: { ...clock.names, ...names },
        ...(manner === undefined ? {} : { manner }),
      },
      ...(base.type === "entered" ? {} : { operands: { support: base } }),
      groups: { life: [...besides, ...operations] },
    },
  };
}

/** Companion types of {@link idlePlay}. */
export namespace idlePlay {
  export interface IProps extends IAutoMovieMotionHumanTemplateParams {
    /** The name of the play. */
    readonly name: string;

    /** The bearing and the habits. */
    readonly idle: IIdle;

    /** What carries the body, bound from `start` to `end`. */
    readonly base:
      | IAutoMovieMotionHumanOperand<string>
      | IAutoMovieMotionHumanPartEntered;

    /** What the body does besides, on the instants of the bearing; nothing when absent. */
    readonly besides?: readonly IAutoMovieMotionHumanOperand<string>[];

    /** Further names of the instants of the bearing, for a base that knows them by those. */
    readonly names?: Readonly<Record<string, string>>;
  }
}
