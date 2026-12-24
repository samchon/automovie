import type { AutoMovieHumanSide } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { held } from "../../../internal/statement/held";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/** The palm of a person who stands still goes back to where it hung at the begin. */
export function goesHome({ person = "a", side = "right", arrives = 0.5 }: goesHome.IHand = {}): AutoMovieMotionReach.IThrough.IPlace {
  const palm = onPart(person, `${side}Palm`);
  return { end: palm, target: held(palm, STAGE_START), arrives, stance: UNSTATED };
}
export namespace goesHome {
  /** Which hand goes, and in how many seconds. The right one of the person `a` in half a second when absent. */
  export interface IHand {
    readonly person?: string;
    readonly side?: AutoMovieHumanSide;
    readonly arrives?: number;
  }
}
