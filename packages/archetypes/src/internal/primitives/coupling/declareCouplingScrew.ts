import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** The slide goes one signed pitch for each full turn of the leader. */
export function declareCouplingScrew(
  { id, leader, follower }: AutoMovieArchetypeCoupling.IPair,
  pitch: IAutoMovieModelDeclaration.IBind<number, string>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum, string> {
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
          right: { operator: "/", left: pitch, right: 360 },
        },
      },
    ],
    range: { least: 0, most: 0 },
  };
}
