import type {
  IAutoMovieModelCouplingStroke,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** Both coordinates go their whole ways from 0 together. */
export function declareCouplingStroke(
  { id, leader, follower }: AutoMovieArchetypeCoupling.IPair,
  travel?: IAutoMovieModelDeclaration.IBind<number, string>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCouplingStroke, string> {
  return {
    type: "stroke",
    id,
    leader: { of: leader },
    follower: { of: follower },
    ...(travel === undefined ? {} : { travel }),
  };
}
