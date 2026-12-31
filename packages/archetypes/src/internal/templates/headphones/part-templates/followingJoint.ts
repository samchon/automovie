import type { IAutoMoviePartAssembly, IAutoMovieRigCoupling } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "./IStandingBodies";

/** A coupling whose numbers may be expressions of an enclosing draw. */
type Coupling = NonNullable<
  NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]
>[number];

/**
 * Let one joint follow another in a fixed ratio.
 *
 * @param follower The joint that follows; state its `drive` as `follower`.
 * @param leader The joint that leads.
 * @param ratio Travel of the follower for one of the leader.
 */
export function followingJoint(
  follower: string,
  leader: string,
  ratio: number,
): IAutoMovieRigCoupling;
export function followingJoint(
  follower: string,
  leader: string,
  ratio: IStandingBodies.Measure,
): Coupling;
export function followingJoint(
  follower: string,
  leader: string,
  ratio: IStandingBodies.Measure,
): Coupling {
  return {
    type: "sum",
    id: `${leader}/${follower}`,
    terms: [
      { coordinate: { of: follower }, factor: 1 },
      { coordinate: { of: leader }, factor: MEASURE.times(-1, ratio) },
    ],
    range: { least: 0, most: 0 },
  };
}
