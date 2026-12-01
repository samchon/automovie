import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarriedCouplingLoad,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCarriedCouplingLoadStanding } from "./humanCarriedCouplingLoadStanding";
import type { IHumanCarriedCouplingLoadStanding } from "./IHumanCarriedCouplingLoadStanding";

/*
 * The tip of a bearer standing still in the coupling's stance that brings its
 * own centre and its share of the borne load over the midpoint of its feet.
 * Parameter bearer: The bearer's body.
 * Parameter coupling: The coupling.
 * Parameter role: The bearer's role; the coupling's first bearer when absent.
 * Returns: Degrees forward (`pitch`) and toward the bearer's right (`roll`),
 * as `HumanCarriedLean.tipped` takes them.
 */
export function humanCarriedCouplingLoadLean(
  bearer: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  role: string = coupling.bearer,
): IAutoMovieMotionHumanCarriedCouplingLoad.ILeanResult {
  // For one bearer the borne mass centre sets the gravitational moment
  // of the pair about the floor. Shared loads act at their support contacts.
  const sole: boolean =
    coupling.contacts.some(
      (contact: IAutoMovieMotionCoupling.IContact): boolean =>
        contact.load > 0,
    ) &&
    coupling.contacts.every(
      (contact: IAutoMovieMotionCoupling.IContact): boolean =>
        contact.load === 0 || contact.on.role === role,
    );
  const at: IHumanCarriedCouplingLoadStanding = humanCarriedCouplingLoadStanding(
    bearer,
    coupling,
    role,
    undefined,
    sole ? coupling.centre : undefined,
  );
  const pair: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(at.own, at.mass),
        AutoMovieEngineVector3.scale(at.borne, at.load),
      ),
      1 / (at.mass + at.load),
    ),
    at.pivot,
  );
  return {
    pitch: (-Math.atan2(pair.z, Math.hypot(pair.x, pair.y)) * 180) / Math.PI,
    roll: (Math.atan2(pair.x, pair.y) * 180) / Math.PI,
  };
}
