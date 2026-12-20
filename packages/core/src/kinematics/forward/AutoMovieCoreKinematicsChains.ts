import {
  type IAutoMovieCurlChainUntilContact,
  type IAutoMoviePose,
} from "@automovie/interface";

import type { ICurlInput } from "../../internal/kinematics/kinematic-chains/ICurlInput";
import { curlChainContactResolution as curlChainContactResolutionOwner } from "../../internal/kinematics/kinematic-chains/curlChainContactResolution";
import { prepareCurlChainUntilContact as prepareCurlChainUntilContactOwner } from "../../internal/kinematics/kinematic-chains/prepareCurlChainUntilContact";

/** Contact-driven chain closure. */
export namespace AutoMovieCoreKinematicsChains {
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
}
