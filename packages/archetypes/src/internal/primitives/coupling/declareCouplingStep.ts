import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** A ratchet advances one tooth per working stroke. */
export function declareCouplingStep(
  pair: AutoMovieArchetypeCoupling.IPair,
  stroke: IAutoMovieModelDeclaration.IBind<number, string>,
  tooth: AutoMovieArchetypeCoupling.ITooth,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingTable, string> {
  return {
    type: "table",
    id: pair.id,
    leader: { of: pair.leader },
    follower: { of: pair.follower },
    rows: [
      { leader: 0, follower: 0 },
      {
        leader: stroke,
        follower: tooth.toward === "greater"
          ? tooth.pitch
          : { operator: "*", left: -1, right: tooth.pitch },
      },
    ],
    oneWay: tooth,
  };
}
