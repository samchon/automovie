import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrive } from "../../templates/AutoMovieArchetypeDrive";

/** A ratchet advances one tooth per working stroke. */
export function declareDriveStep(
  pair: AutoMovieArchetypeDrive.IPair,
  stroke: IAutoMovieModelDeclaration.IBind<number, string>,
  tooth: AutoMovieArchetypeDrive.ITooth,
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
