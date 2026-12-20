import {
  type IAutoMovieCurlChainUntilContact,
  type IAutoMoviePose,
  type IAutoMovieTwoBoneChainArticulation,
} from "@automovie/interface";

import type { ICurlInput } from "../../internal/kinematics/kinematic-chains/ICurlInput";
import type { ITwoBoneChainPrepared } from "../../internal/kinematics/kinematic-chains/ITwoBoneChainPrepared";
import type { ITwoBoneChainPreparedTarget } from "../../internal/kinematics/kinematic-chains/ITwoBoneChainPreparedTarget";
import { curlChainContactResolution as curlChainContactResolutionOwner } from "../../internal/kinematics/kinematic-chains/curlChainContactResolution";
import { prepareCurlChainUntilContact as prepareCurlChainUntilContactOwner } from "../../internal/kinematics/kinematic-chains/prepareCurlChainUntilContact";
import { prepareTwoBoneChainArticulation as prepareTwoBoneChainArticulationOwner } from "../../internal/kinematics/kinematic-chains/prepareTwoBoneChainArticulation";

/** Contact-driven chain closure and two-bone articulation. */
export namespace AutoMovieCoreKinematicsChains {
  /** Fixed source geometry ready to answer repeated target queries. */
  export type ITwoBonePrepared = ITwoBoneChainPrepared;

  /** One target point ready for bend-normal articulation. */
  export type ITwoBonePreparedTarget = ITwoBoneChainPreparedTarget;

  /**
   * Prepare proximal-first contact closure across the requested chains: the
   * rig, the chains and the step are fixed, and each read curls one pose against
   * the colliders where they are.
   */
  export function prepareCurlChainUntilContact(
    input: ICurlInput,
  ): (
    posed: IAutoMoviePose,
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  ) => IAutoMovieCurlChainUntilContact.IResult {
    return prepareCurlChainUntilContactOwner(input);
  }

  /**
   * How far a curled digit's angle may move with the limb that carries it,
   * degrees: a point the limb carries moves by no more than the limb's reach
   * times the joints' tolerance (`AutoMovieGeometryRomTolerance`, in radians) when the limb's
   * chain is resolved to it, and a digit that closes on a contact follows the
   * hand by about as far at its tip, which at its lever (the length from the
   * joint to the digit's tip) turns it by this angle. A curl solves its own
   * contact far finer (a step bisected 30 times); this is the change a curled
   * digit shows when the limb's resolution moves the hand, not the curl's
   * precision.
   * @param reach The limb's reach, metres: its two segments' lengths.
   * @param lever The joint's lever, metres: its length to the digit's tip.
   * @returns Degrees.
   */
  export function curlChainContactResolution(
    reach: number,
    lever: number,
  ): number {
    return curlChainContactResolutionOwner(reach, lever);
  }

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
