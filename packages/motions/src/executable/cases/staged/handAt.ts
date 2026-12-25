import type { AutoMovieBodySide, IAutoMovieFrameOffset } from "@automovie/interface";

import type { sized } from "../../../internal/whole-body/sized";
import { AutoMovieMotionGrip } from "../../../templates/interaction/handling/AutoMovieMotionGrip";
import { AXES } from "./AXES";
import { limbs } from "./limbs";

/** `AutoMovieMotionGrip.placeFor` for one hand of the person `a`, who faces +Z in the world. */
export function handAt(side: AutoMovieBodySide, { from = "chest", ...place }: handAt.IPlace): IAutoMovieFrameOffset {
  return AutoMovieMotionGrip.placeFor({ ...place, body: "a", side, from: from === "world" ? { type: "world" } : from });
}
export namespace handAt {
  /**
   * @template Length What it is stated in: metres of the scene or lengths of the body, or one of them alone where a case counts on with it.
   */
  export interface IPlace<Length extends sized.ILength = sized.ILength> extends Omit<AutoMovieMotionGrip.IPlace, "body" | "side" | "from" | "out" | "up" | "ahead"> {
    /** Link whose joint and axes the place is measured in. The chest when absent. */
    readonly from?: "chest" | "neck" | "head" | "world";
    readonly out: Length;
    readonly up: Length;
    readonly ahead: Length;
  }

  /** The palm looks to the other side of the body. */
  export const INWARD = { x: -1, y: 0, z: 0 } as const;

  /** To the own side of the body. */
  export const OUTWARD = { x: 1, y: 0, z: 0 } as const;

  /** An arm long beside the head. */
  export const OVERHEAD: IPlace = { ...limbs.reach(0.259, 1.31, 0.086), fingers: AXES.up, palm: INWARD };
}
