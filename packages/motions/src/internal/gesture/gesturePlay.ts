import type {
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import type { handPhrase } from "./handPhrase";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/**
 * Perform a gesture over the posture or the carrier the performer entered on.
 *
 * @param name The play's name.
 * @param staged The gesture's clock and what the hands do on it.
 * @param decisive The instant the gesture is about.
 * @param besides What the rest of the body does on the same clock.
 * @returns The play.
 */
export function gesturePlay(
  name: string,
  staged: handPhrase.IPhrase,
  decisive: string,
  besides: readonly IAutoMovieMotionHumanOperand<string>[],
): IAutoMovieMotionHumanPlay {
  return {
    name,
    law: {
      type: "human",
      timing: { type: "input" },
      base: AutoMovieMotionHumanBase.entered(),
      parts: [{ type: "inputs", name: "stroke", over: ["base"] }],
      policy: { family: "gesture", decisive },
    },
    binding: {
      timing: staged.clock,
      groups: { stroke: [...staged.operations, ...besides] },
    },
  };
}
