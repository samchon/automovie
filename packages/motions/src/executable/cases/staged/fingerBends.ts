import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import { AutoMovieMotionGrip } from "../../../templates/interaction/handling/AutoMovieMotionGrip";

/** Bends of the digits of one hand of the person `a`. A digit that is not named is left open. */
export function fingerBends(side: AutoMovieHumanSide, fingers: fingerBends.IFingers): readonly IAutoMovieMotionBend[] {
  return AutoMovieMotionGrip.bends({ body: "a", side }, fingers);
}
export namespace fingerBends {
  export type IDigit = AutoMovieMotionGrip.IDigit;
  export type IFingers = AutoMovieMotionGrip.IFingers;
}
