import type { IAutoMovieModelCoupling } from "@automovie/interface";

/**
 * A joint that goes at a fixed ratio to another one, as a flap goes with its lever.
 *
 * @param follower The joint that follows, whose `drive` is `follower`.
 * @param leader The joint that leads it.
 * @param ratio The way of the follower over that of the leader. Absent, both go alike.
 */
export function following(
  follower: string,
  leader: string,
  ratio: number = 1,
): IAutoMovieModelCoupling {
  return {
    type: "sum",
    id: `${follower}Follows`,
    terms: [
      { coordinate: { of: follower }, factor: 1 },
      { coordinate: { of: leader }, factor: -ratio },
    ],
    range: { least: 0, most: 0 },
  };
}
