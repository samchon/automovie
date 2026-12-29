import type { IAutoMovieRigCouplingSum } from "@automovie/interface";

import type { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";

/** The follower less its driven travel equals the stated offset. */
export function declareDrive(
  { id, leader, follower }: Drive.IPair,
  ratio: number,
  offset: number,
): IAutoMovieRigCouplingSum {
  return {
    type: "sum", id,
    terms: [
      { coordinate: { of: follower }, factor: 1 },
      { coordinate: { of: leader }, factor: -ratio },
    ],
    range: { least: offset, most: offset },
  };
}
