import type {
  IAutoMovieTwoBoneChainArticulation,
} from "@automovie/interface";

import type { ITwoBoneChainPrepared } from "../../internal/kinematics/kinematic-chains/ITwoBoneChainPrepared";
import type { ITwoBoneChainPreparedTarget } from "../../internal/kinematics/kinematic-chains/ITwoBoneChainPreparedTarget";
import { prepareTwoBoneChainArticulation as prepareTwoBoneChainArticulationOwner } from "../../internal/kinematics/kinematic-chains/prepareTwoBoneChainArticulation";

/** Prepare two-bone articulation for a family of targets. */
export namespace AutoMovieGeometryKinematicsChains {
  /** Fixed source geometry ready to answer repeated target queries. */
  export type ITwoBonePrepared = ITwoBoneChainPrepared;

  /** One target point ready for bend-normal articulation. */
  export type ITwoBonePreparedTarget = ITwoBoneChainPreparedTarget;

  /**
   * Prepare fixed lengths and rest directions at the first actual geometric
   * solve. The source frames/end must stay unchanged until caller release. Each
   * target prepares its own reach axis and law-of-cosines lift; a root target
   * returns null before scalar triangle admission, as in the direct entry.
   * Source frame inverses/local fore direction are lazy at their original
   * first-use sites and shared only after successful computation. All candidate
   * orientations and clinical decomposition remain actual.
   *
   * Preparation and each new target take constant arithmetic and fixed-size
   * records. A target's repeated solves omit only identical completed geometry;
   * every normal still runs the original plane, aim and quaternion formulas.
   * The caller owns one source reader for a chain operation and each target
   * reader for that target's search, releasing both on completion or failure.
   * No target history, candidate result, global cache or callback is retained.
   */
  export function prepareTwoBoneChainArticulation(
    props: Pick<
      IAutoMovieTwoBoneChainArticulation.IProps,
      "upper" | "lower" | "end"
    >,
  ): ITwoBonePrepared | null {
    return prepareTwoBoneChainArticulationOwner(props);
  }
}
