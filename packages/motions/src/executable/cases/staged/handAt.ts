import type { AutoMovieHumanSide, IAutoMovieFrameOffset } from "@automovie/interface";

import type { sized } from "../../../internal/whole-body/sized";
import { AutoMovieMotionGrip } from "../../../templates/interaction/handling/AutoMovieMotionGrip";

/** `AutoMovieMotionGrip.placeFor` for one hand of the person `a`, who faces +Z in the world. */
export function handAt(side: AutoMovieHumanSide, { from = "chest", ...place }: handAt.IPlace): IAutoMovieFrameOffset {
  return AutoMovieMotionGrip.placeFor({ ...place, body: "a", side, from: from === "world" ? { type: "world" } : from });
}
export namespace handAt {
  /**
   * @template Length What it is stated in: metres of the scene or lengths of the body, and `number` where a case counts on with the metres.
   */
  export interface IPlace<Length extends sized.ILength = sized.ILength> extends Omit<AutoMovieMotionGrip.IPlace, "body" | "side" | "from" | "out" | "up" | "ahead"> {
    /** Link whose joint and axes the place is measured in. The chest when absent. */
    readonly from?: "chest" | "neck" | "head" | "world";
    readonly out: Length;
    readonly up: Length;
    readonly ahead: Length;
  }
}
