import type {
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieContactReceipt,
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

import { preparePhysicalSupportCollectorCollect } from "../../internal/physical-support/preparePhysicalSupportCollectorCollect";
import type { AutoMovieCoreXpbdBody } from "../solver/AutoMovieCoreXpbdBody";
import type { AutoMovieCoreXpbdWorld } from "../solver/AutoMovieCoreXpbdWorld";

/**
 * A body's limbs' actual floor support at one local time.
 *
 * Read against the world's last step and the run's compliant receipts.
 */
export namespace AutoMovieCorePhysicalSupportCollector {
  /**
   * Prepare the reader of each limb's actual floor support.
   *
   * Rigid floor contacts the last step solved on the limb's patch, then
   * recent positive compliant impulses there; nothing is projected, and a
   * limb with no sample returns nothing.
   *
   * A rigid manifold counts when its normal toward the floor is within 60
   * degrees of down (`y < -0.5`); each pressing point is a sample with the
   * pair's friction, and a positive impulse marks the limb loaded. A
   * compliant receipt counts while its latest sample by `t` is within its
   * duration plus a substep, the limb's side received a positive impulse in
   * the same cone; it carries the mean of its friction and the floor's 0.7
   * and marks the limb loaded. Samples at one horizontal place on one carrier
   * are one application point.
   *
   * @param input The world, owner, patch pattern, segment bodies, collider
   *   identities and substep.
   * @returns From the receipts and the local time, one support per limb with
   *   samples: the limb's declared world point, its sample points and samples,
   *   and whether it is loaded.
   */
  export function prepareCollect(
    input: AutoMovieCorePhysicalSupportCollector.IInput,
  ): (
    contacts: readonly IAutoMovieContactReceipt[],
    t: number,
  ) => IAutoMovieCollectPhysicalSupports.ISupport[] {
    return preparePhysicalSupportCollectorCollect(input);
  }

  /** What one support reading needs. */
  export interface IInput {
    /** The world, between steps; its last step's manifolds are read. */
    world: AutoMovieCoreXpbdWorld;

    /** Scene identity of the body whose limbs are read. */
    body: string;

    /** The body's profile: its materials' friction and compliance. */
    profile: IAutoMoviePhysicalProfile;

    /** The limbs, their patch colliders' bones and declared local points. */
    pattern: IAutoMovieFootfallPattern;

    /** The body's segment bodies by bone. */
    segments: readonly AutoMovieCoreXpbdBody[];

    /** Scene identity of every bound collider, by handle. */
    colliders: readonly (IAutoMovieContactReceipt["a"] | undefined)[];

    /** The solver substep, seconds. */
    dt: number;
  }
}
