import type { AutoMovieBodySide } from "@automovie/interface";

import { triggerDrawn } from "../../../internal/shooting/triggerDrawn";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IFingers } from "../../../internal/whole-body/IFingers";
import type { AutoMovieMotionShooting } from "../../../templates/archery/AutoMovieMotionShooting";

const { grippedWide: WIDE } = FINGERS;

/** `triggerDrawn` for the right index finger of the person `a` where nobody and no side is named, in seconds that are chosen and not measured where none are stated. */
export function triggerPulled({ person = "a", side = "right", meets = 0.1, releases = 0.15, ...trigger }: triggerPulled.ITrigger): AutoMovieMotionShooting.IShoot.ITrigger {
  return triggerDrawn({ ...trigger, body: person, side, meets, releases });
}
export namespace triggerPulled {
  /** Which trigger, and whose finger. */
  export interface ITrigger extends Omit<triggerDrawn.ITrigger, "body" | "side" | "meets" | "releases">, Partial<Pick<triggerDrawn.ITrigger, "meets" | "releases">> {
    readonly person?: string;
    readonly side?: AutoMovieBodySide;
  }

  /** The hand round a grip of 3 to 4 cm in staged weapon cases. Its index is left to the trigger. */
  export const HAND: IFingers = { Thumb: WIDE.Thumb, Middle: WIDE.Middle, Ring: WIDE.Ring, Little: WIDE.Little };
}
