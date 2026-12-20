import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionChainTwist } from "../../motion/chain/AutoMovieGeometryMotionChainTwist";

/**
 * Read one fitted pose with the requested orientation and optional seed.
 */
export type ISplit = (
  pose: IAutoMoviePose,
  rotation: IAutoMovieQuaternion,
  near?: IAutoMovieFitChainToTargetProps["near"],
) => AutoMovieGeometryMotionChainTwist.IResult;
