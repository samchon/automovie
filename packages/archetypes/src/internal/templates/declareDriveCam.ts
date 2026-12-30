import type { IAutoMovieRigCouplingTable } from "@automovie/interface";
import type { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";

/** One complete round, with the follower at its starting height again at the last row. */
export function declareDriveCam(pair: Drive.IPair, rows: IAutoMovieRigCouplingTable["rows"]): IAutoMovieRigCouplingTable {
  return {
    type: "table",
    id: pair.id,
    leader: { of: pair.leader },
    follower: { of: pair.follower },
    rows,
    repeats: true,
    closed: true,
  };
}
