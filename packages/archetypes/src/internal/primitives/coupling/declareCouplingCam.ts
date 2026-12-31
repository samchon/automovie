import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** One complete round, with the follower at its starting height again at the last row. */
export function declareCouplingCam(
  pair: AutoMovieArchetypeCoupling.IPair,
  rows: IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingTable["rows"], string>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingTable, string> {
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
