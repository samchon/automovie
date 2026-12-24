import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import type { ITouchPair } from "../surface-touch/ITouchPair";

/** A round surface over a flat one or over any other one. */
export interface IRollingPair {
  /** The frame of the lower side, in whose axes the touch is read. `x` and `z` span the plane of a flat one. */
  readonly flat: IAutoMovieResolvedFrameFixed;

  /** The frame of the round side, moved to the point about which it turns. */
  readonly round: IAutoMovieResolvedFrameFixed;

  /** That point in the axes of the frame that the relation names, metres. */
  readonly pivot: IAutoMovieVector3;

  /** The round surface seen from that point, in the same axes. */
  readonly surface: ISurfacePoints;

  /** Both surfaces, the round one seen from that point too, or `null` where the lower one is a plane. */
  readonly touch: ITouchPair | null;

  /** Whether the round side is the first one of the relation. */
  readonly first: boolean;
}
