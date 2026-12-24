import type { AutoMovieHumanSide } from "@automovie/interface";

import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionGrip } from "../../../templates/interaction/handling/AutoMovieMotionGrip";

/** `AutoMovieMotionGrip.closes` for the right hand of the person `a` where no other one is named. */
export function graspOf({ person = "a", side = "right", ...grasp }: graspOf.IHand): AutoMovieMotionClosing.IGrasp {
  return AutoMovieMotionGrip.closes({ ...grasp, body: person, side });
}
export namespace graspOf {
  export interface IHand extends Omit<AutoMovieMotionGrip.ICloses, "body" | "side"> {
    readonly person?: string;
    readonly side?: AutoMovieHumanSide;
  }
}
