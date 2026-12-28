import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { caseStand } from "./caseStand";
import type { foothold } from "../../../internal/whole-body/foothold";
import type { sized } from "../../../internal/whole-body/sized";

/** A part of a foot of the person `a`, such as `leftHeel`, somewhat to the left and ahead of where it stood at the begin, and turned there. */
export function footing(part: string, place: foothold.IGoes, span: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to" | "sets">): AutoMovieMotionPassage.ICourse.IContact {
  return caseStand().footing(part, place, span);
}
export namespace footing {
  /** To the left, up and ahead, in metres of the scene or in lengths of the body. */
  export interface IShift extends sized.IShift {}
}
