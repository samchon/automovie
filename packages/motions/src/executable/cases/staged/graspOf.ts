import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionGrip } from "../../../templates/interaction/handling/AutoMovieMotionGrip";
import { barShape } from "./barShape";

/** `AutoMovieMotionGrip.closes` for the right hand of the person `a` where no other one is named, as near to the thing as `graspOf.TOUCH` says and opening as `graspOf.PARTS` says. */
export function graspOf({ person = "a", side = "right", radius, ...grasp }: graspOf.IHand): AutoMovieMotionClosing.IGrasp {
  return AutoMovieMotionGrip.closes({ ...AutoMovieMotionGrip.CUPPED, opening: "hand", ...graspOf.TOUCH, parts: graspOf.PARTS, ...grasp, body: person, side, ...(radius !== undefined && radius >= 0.005 && radius <= 0.02 ? { closed: barShape(radius) } : {}) });
}
export namespace graspOf {
  export interface IHand extends Partial<Pick<AutoMovieMotionGrip.ICloses, "digits" | "open" | "opening" | "opposes" | "later">> {
    readonly on: string;
    readonly person?: string;
    readonly side?: AutoMovieBodySide;

    /** Metres from the middle line to the surface of a bar at the roots of the fingers, of 5 to 20 mm. Outside that range or absent, the digits close until they touch. */
    readonly radius?: number;
  }

  /** Metres by which the digits of the staged people press in, and from which they count as closed. Chosen, not measured. */
  export const TOUCH = { depth: 0.002, spread: 0.015 } as const;

  /** Seconds around the end of a hold in which they open. Chosen, not measured. */
  export const PARTS = { begins: 0.15, solid: 0.05 } as const;
}
