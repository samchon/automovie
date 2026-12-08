import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../../../reference-frames/UP";

/**
 * Keep the named planted foot when its other foot makes the next step.
 */
export function foot(
  side: AutoMovieHumanSide,
  at: IAutoMovieVector3,
): IAutoMovieMotionHumanSupport.IContact {
  return {
    part: `${side}Foot`,
    kind: "bear",
    target: { kind: "point", frame: "world", at, normal: UP },
  };
}
