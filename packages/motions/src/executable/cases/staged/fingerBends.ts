import type { AutoMovieBodySide } from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import { grip } from "../../../internal/handling/grip";

/** Bends of the digits of one hand of the person `a`. A digit that is not named is left open. */
export function fingerBends(side: AutoMovieBodySide, fingers: fingerBends.IFingers): readonly IAutoMovieMotionBend[] {
  return grip.bends({ body: "a", side }, fingers);
}
export namespace fingerBends {
  export type IDigit = grip.IDigit;
  export type IFingers = grip.IFingers;
}
