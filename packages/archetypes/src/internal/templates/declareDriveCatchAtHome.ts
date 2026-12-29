import type { IAutoMovieRigCouplingSum } from "@automovie/interface";
import type { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";

/** A catch keeps its follower at home until released. */
export function declareDriveCatchAtHome(pair: Drive.IPair, until = 0): IAutoMovieRigCouplingSum {
  const home = { least: 0, most: 0 };
  return {
    type: "sum", id: pair.id, range: home,
    terms: [{ coordinate: { of: pair.follower }, factor: 1 }],
    while: [
      { coordinate: { of: pair.follower }, range: home },
      { coordinate: { of: pair.leader }, range: { least: 0, most: until } },
    ],
  };
}
