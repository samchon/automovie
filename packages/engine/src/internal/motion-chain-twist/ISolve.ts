import { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";

import type { ISolution } from "./ISolution";

/**
 * The distal solve of one chain, for its fixed effector frame.
 */
export type ISolve = (
  request: AutoMovieEngineMotionDistalTwist.IRequest,
) => ISolution;
