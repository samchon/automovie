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
   * Prepare fixed lengths, frame inverses and rest directions for one chain.
   *
   * Keep the source frames and target point unchanged while using their
   * readers. Each target shares its reach axis and lift across bend normals.
   * A link shorter than one micrometre returns null at preparation. A target
   * closer than one micrometre to the root returns null at the target read.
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
