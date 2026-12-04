import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEventJoinRing,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import * as implementation from "../internal/root-attachment/humanEventJoinRing";

/**
 * The parent's ring at an event as the event join reads it: sampled densely by
 * phase with its length along the ring, the weight of each phase on the child's
 * arcs (fading to zero over {@link TAPER} mm before each pinch), and the nearest
 * point of the ring to any point.
 */
export namespace AutoMovieHumanEventJoinRing {
  /** Fade length before a pinch, mm. */
  export const TAPER = implementation.TAPER;

  /** Samples of the dense parent ring. */
  export const RING = implementation.RING;

  /**
   * The parent's ring at an event and the weight of its phases on the child's
   * arcs.
   */
  export function parentRing(
    parent: IAutoMovieLoftChain,
    direction: "down" | "up",
    arcs: IAutoMovieHumanEventJoinRing.ParentRingArcs,
  ): IAutoMovieHumanEventJoinRing.IRing {
    return implementation.parentRing(parent, direction, arcs);
  }

  /**
   * Nearest point of a dense ring to p: its phase, the point on the closer
   * neighbouring segment, the distance, and the nearest sample's index. A
   * caller walking a ring in order passes the sample it found last as `guess`:
   * its distance bounds the scan from the first step, so the arc length bound
   * passes over almost every sample.
   */
  export function nearest(
    ring: IAutoMovieHumanEventJoinRing.IRing,
    p: AutoMovieVector3Tuple,
    guess?: number,
  ): IAutoMovieHumanEventJoinRing.NearestResult {
    return implementation.nearest(ring, p, guess);
  }
}
