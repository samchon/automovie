import type { IAutoMovieModelDeclaration, IAutoMovieRigCouplingSum } from "@automovie/interface";

import type { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";

/** A linear follower, including its signed direction and rest offset. */
export function declareDriveFollow(
  { id, leader, follower }: Drive.IPair,
  ratio = 1,
  offset = 0,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum, string> {
  return {
    type: "sum",
    id,
    terms: [
      { coordinate: { of: follower }, factor: 1 },
      { coordinate: { of: leader }, factor: { operator: "*", left: -1, right: ratio } },
    ],
    range: { least: offset, most: offset },
  };
}
