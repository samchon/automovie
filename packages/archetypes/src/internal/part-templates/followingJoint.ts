import type { IAutoMovieRigCoupling } from "@automovie/interface";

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
): IAutoMovieRigCoupling {
  return {
    type: "sum",
    id: `${leader}/${follower}`,
    terms: [
      { coordinate: { of: follower }, factor: 1 },
      { coordinate: { of: leader }, factor: -ratio },
    ],
    range: { least: 0, most: 0 },
  };
}
