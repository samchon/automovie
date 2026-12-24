import type { AutoMovieHumanSide } from "@automovie/interface";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGrip } from "../../../templates/interaction/handling/AutoMovieMotionGrip";

/** The palm of a person who stands still goes back to where it hung at the begin. */
export function goesHome({ person = "a", side = "right", arrives = 0.5 }: goesHome.IHand = {}): AutoMovieMotionReach.IThrough.IPlace {
  return AutoMovieMotionGrip.home({ body: person, side, stood: STAGE_START, arrives });
}
export namespace goesHome {
  /** Which hand goes, and in how many seconds. The right one of the person `a` in half a second when absent. */
  export interface IHand {
    readonly person?: string;
    readonly side?: AutoMovieHumanSide;
    readonly arrives?: number;
  }
}
