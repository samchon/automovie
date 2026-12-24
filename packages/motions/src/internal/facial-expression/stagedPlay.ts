import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/**
 * One performance of an acting beat: its phases in order and the operations
 * bound on them, over whatever posture the performer entered in.
 *
 * @param name The play's name.
 * @param phases The phases in order; each name is the instant that opens it.
 * @param operations The operations bound on those instants, with `start` and
 *   `end` for the bounds of the whole.
 * @param manner The quality of the movement; none when absent.
 * @param free The hands that must hold nothing as it starts; none when absent.
 * @returns The play.
 */
export function stagedPlay(
  name: string,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase[],
  operations: readonly IAutoMovieMotionHumanOperand<string>[],
  manner?: IAutoMovieMotionManner,
  free?: readonly AutoMovieHumanSide[],
): IAutoMovieMotionHumanPlay {
  return {
    name,
    law: {
      type: "human",
      timing: { type: "input" },
      base: AutoMovieMotionHumanBase.entered(
        free === undefined || free.length === 0 ? {} : { require: { free } },
      ),
      parts: [{ type: "inputs", name: "operations", over: ["base"] }],
      policy: {},
    },
    binding: {
      timing: { phases, ...(manner === undefined ? {} : { manner }) },
      groups: { operations },
    },
  };
}
