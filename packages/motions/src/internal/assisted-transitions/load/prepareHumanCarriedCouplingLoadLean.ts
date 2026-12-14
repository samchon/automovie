import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarriedCouplingLoad,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCarriedCouplingPoseStood } from "../placement/prepareHumanCarriedCouplingPoseStood";
import type { IHumanCarriedCouplingLoadStanding } from "./IHumanCarriedCouplingLoadStanding";
import { prepareHumanCarriedCouplingLoadStanding } from "./prepareHumanCarriedCouplingLoadStanding";

/**
 * The tip of a bearer standing still in the coupling's stance that brings its
 * own centre and its share of the borne load over the midpoint of its feet.
 * Parameter bearer: The bearer's body.
 * Parameter coupling: The coupling.
 * Returns: The reader, from the bearer's role (the coupling's first bearer when
 * absent), of the degrees forward (`pitch`) and toward the bearer's right
 * (`roll`), as `HumanCarriedLean.tipped` takes them.
 */
export function prepareHumanCarriedCouplingLoadLean(
  bearer: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
): (role?: string) => IAutoMovieMotionHumanCarriedCouplingLoad.ILeanResult {
  const bearing: readonly IAutoMovieMotionCoupling.IContact[] =
    coupling.contacts.filter(
      (contact: IAutoMovieMotionCoupling.IContact): boolean =>
        contact.load !== 0,
    );
  const pressed: boolean = bearing.some(
    (contact: IAutoMovieMotionCoupling.IContact): boolean => contact.load > 0,
  );
  const stood: ReturnType<typeof prepareHumanCarriedCouplingPoseStood> =
    prepareHumanCarriedCouplingPoseStood(bearer);
  return (
    role: string = coupling.bearer,
  ): IAutoMovieMotionHumanCarriedCouplingLoad.ILeanResult => {
    // For one bearer the borne mass centre sets the gravitational moment
    // of the pair about the floor. Shared loads act at their support contacts.
    const sole: boolean =
      pressed &&
      bearing.every(
        (contact: IAutoMovieMotionCoupling.IContact): boolean =>
          contact.on.role === role,
      );
    const standing: ReturnType<
      typeof prepareHumanCarriedCouplingLoadStanding
    > = prepareHumanCarriedCouplingLoadStanding(
      bearer,
      coupling,
      role,
      sole ? coupling.centre : undefined,
    );
    const at: IHumanCarriedCouplingLoadStanding = standing.at(
      stood(standing.stance),
    );
    const pair: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(at.own, at.mass),
          AutoMovieCoreVector3.scale(at.borne, at.load),
        ),
        1 / (at.mass + at.load),
      ),
      at.pivot,
    );
    return {
      pitch: (-Math.atan2(pair.z, Math.hypot(pair.x, pair.y)) * 180) / Math.PI,
      roll: (Math.atan2(pair.x, pair.y) * 180) / Math.PI,
    };
  };
}
