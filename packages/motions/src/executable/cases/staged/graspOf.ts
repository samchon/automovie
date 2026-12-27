import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { grip } from "../../../internal/handling/grip";
import { barShape } from "./barShape";

/** `grip.closes` for the right hand of the person `a` where no other one is named. */
export function graspOf({ person = "a", side = "right", radius, ...grasp }: graspOf.IHand): AutoMovieMotionClosing.IGrasp {
  return grip.closes({ ...grasp, body: person, side, ...(radius !== undefined && radius >= 0.005 && radius <= 0.02 ? { closed: barShape(radius) } : {}) });
}
export namespace graspOf {
  export interface IHand extends Omit<grip.ICloses, "body" | "side" | "closed"> {
    readonly person?: string;
    readonly side?: AutoMovieBodySide;

    /** Metres from the middle line to the surface of a bar at the roots of the fingers, of 5 to 20 mm. Outside that range or absent, the digits close until they touch. */
    readonly radius?: number;
  }
}
