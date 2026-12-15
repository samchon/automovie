import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFrame,
} from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { CONTEST_PALM } from "./CONTEST_PALM";

/** Set a palm just outside, above and ahead of its own shoulder. */
export function contestPalm(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  height: number,
  forward: number,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side },
    target: {
      type: "offset",
      of: { type: "place", name: "shoulder", side },
      transform: {
        position: AutoMovieMotionHumanFrame.armOffset(context, side, {
          x: 0.1,
          y: height,
          z: forward,
        }),
        rotation: CONTEST_PALM,
      },
    },
    track: "live",
  };
}
