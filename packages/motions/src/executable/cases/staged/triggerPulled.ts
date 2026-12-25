import type { AutoMovieBodySide } from "@automovie/interface";

import { triggerDrawn } from "../../../internal/shooting/triggerDrawn";
import type { AutoMovieMotionShooting } from "../../../templates/archery/AutoMovieMotionShooting";

/** `triggerDrawn` for the right index finger of the person `a` where nobody and no side is named. */
export function triggerPulled({ person = "a", side = "right", ...trigger }: triggerPulled.ITrigger): AutoMovieMotionShooting.IShoot.ITrigger {
  return triggerDrawn({ ...trigger, body: person, side });
}
export namespace triggerPulled {
  /** Which trigger, and whose finger. */
  export interface ITrigger extends Omit<triggerDrawn.ITrigger, "body" | "side"> {
    readonly person?: string;
    readonly side?: AutoMovieBodySide;
  }

  /** The hand round the grip. Its index is left to the trigger. */
  export const { HAND } = triggerDrawn;
}
