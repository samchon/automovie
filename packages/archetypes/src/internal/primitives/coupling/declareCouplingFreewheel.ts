import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** A turning leader carries the follower by a ratio one way, and the follower may run ahead. */
export function declareCouplingFreewheel(
  input: AutoMovieArchetypeCoupling.IFreewheel,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingTable, string> {
  const whileConditions = input.while?.length
    ? {
        while: input.while.map(({ by, from, to }) => ({
          coordinate: { of: by },
          range: { least: from, most: to },
        })),
      }
    : {};
  return {
    type: "table",
    id: input.id,
    leader: { of: input.leader },
    follower: { of: input.follower },
    rows: [
      { leader: 0, follower: 0 },
      {
        leader: 360,
        follower: { operator: "*", left: 360, right: input.ratio },
      },
    ],
    repeats: true,
    at: "engaged",
    oneWay: { toward: input.ahead },
    ...whileConditions,
  };
}
