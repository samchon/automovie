import { AutoMovieCoreMotionDistalTwist } from "../../motion/evaluation/AutoMovieCoreMotionDistalTwist";
import type { ISolution } from "./ISolution";

/**
 * The distal solve of one chain, for its fixed effector frame.
 */
export type ISolve = (
  request: AutoMovieCoreMotionDistalTwist.IRequest,
) => ISolution;
