import type { IAutoMovieFrameReference } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/** A frame comes to another one and has its axes there. */
export function comesTo(end: IAutoMovieFrameReference, target: IAutoMovieFrameReference, arrives: number): AutoMovieMotionReach.IThrough.IPlace {
  return { end, target, arrives, hold: { turnX: NONE, turnY: NONE, turnZ: NONE }, stance: UNSTATED };
}

const NONE = { type: "held", value: 0 } as const;
