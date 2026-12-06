import type {
  IAutoMovieAxisFrame,
  IAutoMoviePreparedChainPlant,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";

/** A prepared chain's distal-twist range inputs. */
export interface IDistalTwistRangeProps {
  prepared: Pick<
    IAutoMoviePreparedChainPlant,
    "upper" | "lowerRotation" | "lowerDomain"
  >;
  axis: IAutoMovieVector3;
  frame: IAutoMovieAxisFrame | undefined;
  flexion: IAutoMovieVector3;
  fixed: AutoMovieEngineMotionDistalTwist.IPrepared;
}
