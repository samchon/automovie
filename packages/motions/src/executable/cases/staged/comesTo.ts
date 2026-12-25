import type { IAutoMovieFrameReference } from "@automovie/interface";

import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { propAct } from "./propAct";

/** A frame comes to another one and has its axes there. */
export function comesTo(end: IAutoMovieFrameReference, target: IAutoMovieFrameReference, arrives: number): AutoMovieMotionReach.IThrough.IPlace {
  return propAct.comes(end, target, arrives, propAct.SQUARE);
}
