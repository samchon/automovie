import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { entryFootPoint } from "./entryFootPoint";

/** Keep a support at the displayed entry sole or ball with a vertical normal. */
export function footEntryContact<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  point: ("ball") | undefined,
): IAutoMovieMotionHumanBase.ISupportContact<Instant> {
  return {
    effector: {
      type: "foot",
      side,
      ...(point === undefined ? {} : { point }),
    },
    target: {
      type: "world",
      transform: {
        position: entryFootPoint(context, side, point ?? "sole"),
        rotation: AutoMovieCoreQuaternion.identity(),
      },
    },
  };
}
