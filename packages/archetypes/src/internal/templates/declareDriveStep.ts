import type { IAutoMovieModelDeclaration, IAutoMovieRigCouplingTable } from "@automovie/interface";
import type { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";

/** The table and the catch share one declared tooth spacing. */
export function declareDriveStep(
  pair: Drive.IPair,
  stroke: number,
  tooth: Drive.ITooth,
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
