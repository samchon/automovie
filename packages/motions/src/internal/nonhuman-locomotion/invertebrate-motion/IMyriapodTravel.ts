import type { IAutoMovieCoreMotionChainAlong } from "@automovie/core";

import type { AutoMovieMotionInvertebrate } from "../../../primitives/legged/invertebrate/AutoMovieMotionInvertebrate";

/** Resolved chain links, prepared path and leg wave on the film clock. */
export interface IMyriapodTravel
  extends Omit<IAutoMovieCoreMotionChainAlong.IProps, "links"> {
  segments: readonly (IAutoMovieCoreMotionChainAlong.ILink &
    Pick<AutoMovieMotionInvertebrate.ISegment, "pairs">)[];
  stride: AutoMovieMotionInvertebrate.IMyriapodTravel["stride"];
}
