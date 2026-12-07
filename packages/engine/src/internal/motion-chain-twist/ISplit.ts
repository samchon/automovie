import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieEngineMotionChainTwist } from "../../motion/AutoMovieEngineMotionChainTwist";

/**
 * Read one fitted pose with the requested orientation and optional seed.
 */
export type ISplit = (
  pose: IAutoMoviePose,
  rotation: IAutoMovieQuaternion,
  near?: IAutoMovieFitChainToTargetProps["near"],
) => AutoMovieEngineMotionChainTwist.IResult;
