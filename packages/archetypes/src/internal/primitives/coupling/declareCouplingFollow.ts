import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** A linear follower, including its signed direction, rest offset and active conditions. */
export function declareCouplingFollow(
  { id, leader, follower }: AutoMovieArchetypeCoupling.IPair,
  ratio?: IAutoMovieModelDeclaration.IBind<number, string>,
  offset?: IAutoMovieModelDeclaration.IBind<number, string>,
  conditions?: readonly AutoMovieArchetypeCoupling.ICondition[],
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum, string> {
  const whileConditions = conditions?.length
    ? {
        while: conditions.map(({ by, from, to }) => ({
          coordinate: { of: by },
          range: { least: from, most: to },
        })),
      }
    : {};
  return {
    type: "sum",
    id,
    terms: [
      { coordinate: { of: follower }, factor: 1 },
      {
        coordinate: { of: leader },
        factor: {
          operator: "*",
          left: -1,
          right: ratio ?? 1,
        },
      },
    ],
    range: { least: offset ?? 0, most: offset ?? 0 },
    ...whileConditions,
  };
}
