import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { grip } from "../../../internal/handling/grip";

/** `grip.closes` for the right hand of the person `a` where no other one is named. */
export function graspOf({ person = "a", side = "right", ...grasp }: graspOf.IHand): AutoMovieMotionClosing.IGrasp {
  return grip.closes({ ...grasp, body: person, side });
}
export namespace graspOf {
  export interface IHand extends Omit<grip.ICloses, "body" | "side"> {
    readonly person?: string;
    readonly side?: AutoMovieBodySide;
  }
}
