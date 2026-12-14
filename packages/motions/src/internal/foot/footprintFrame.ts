import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IFootPatternFrame } from "./IFootPatternFrame";
import { entryFootPoint } from "./entryFootPoint";

/** Bind the body's forward axes at a foot while retaining its displayed attitude. */
export function footprintFrame(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  heading: IAutoMovieQuaternion,
  inverse: IAutoMovieQuaternion,
): IFootPatternFrame {
  return {
    target: {
      type: "world",
      transform: {
        position: entryFootPoint(context, side, "ball"),
        rotation: heading,
      },
    },
    relativeRotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(
        inverse,
        context.entry.feet[side].rotation,
      ),
    ),
  };
}
