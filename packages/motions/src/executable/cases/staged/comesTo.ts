import type { IAutoMovieFrameReference } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/** A frame comes to another one and has its axes there. */
export function comesTo(end: IAutoMovieFrameReference, target: IAutoMovieFrameReference, arrives: number): AutoMovieMotionReach.IThrough.IPlace {
  return { end, target, arrives, hold: { turnX: ZERO, turnY: ZERO, turnZ: ZERO }, stance: UNSTATED };
}
