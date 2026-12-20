import { AutoMovieGeometryMotionDistalTwist } from "../../motion/chain/AutoMovieGeometryMotionDistalTwist";
import type { ISolution } from "./ISolution";

/**
 * The distal solve of one chain, for its fixed effector frame.
 */
export type ISolve = (
  request: AutoMovieGeometryMotionDistalTwist.IRequest,
) => ISolution;
