import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { sized } from "../../../internal/whole-body/sized";

/** A part of a foot of the person `a`, such as `leftHeel`, somewhat to the left and ahead of where it stood at the begin. */
export function footing(part: string, place: sized.IShift, span: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to" | "sets">): AutoMovieMotionPassage.ICourse.IContact {
  return standsOn({ body: "a", stood: STAGE_START }).footing(part, place, span);
}
export namespace footing {
  /** Metres of the scene to the left, up and ahead. */
  export interface IShift extends sized.IPlace {}
}
