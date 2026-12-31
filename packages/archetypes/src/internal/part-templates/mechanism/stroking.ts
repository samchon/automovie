import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { PartMeasure } from "./PartMeasure";

/**
 * A joint that goes its stated way while another one goes the whole of its own, as a flap goes
 * with its lever.
 *
 * Use it between two limits, and `following` between joints that turn without end.
 *
 * @param follower The joint that follows, whose `drive` is `follower`.
 * @param leader The joint that leads it.
 * @param rows Places of the leader, rising over its whole range, each with that of the follower.
 */
export function stroking(
  follower: string,
  leader: string,
  rows: readonly (readonly [leader: PartMeasure, follower: PartMeasure])[],
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string> {
  return {
    type: "table",
    id: `${follower}Stroke`,
    leader: { of: leader },
    follower: { of: follower },
    rows: rows.map(([from, to]) => ({ leader: from, follower: to })),
  };
}
