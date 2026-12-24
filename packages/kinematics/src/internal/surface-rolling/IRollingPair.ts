import type { IAutoMovieResolvedFrameFixed, IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";

/** A round surface over a flat one. */
export interface IRollingPair {
  /** The frame whose `x` and `z` span the plane. */
  readonly flat: IAutoMovieResolvedFrameFixed;

  /** The frame of the round side, moved to the point about which it turns. */
  readonly round: IAutoMovieResolvedFrameFixed;

  /** That point in the axes of the frame that the relation names, metres. */
  readonly pivot: IAutoMovieVector3;

  /** The round surface seen from that point, in the same axes. */
  readonly surface: ISurfacePoints;

  /** Whether the round side is the first one of the relation. */
  readonly first: boolean;
}
