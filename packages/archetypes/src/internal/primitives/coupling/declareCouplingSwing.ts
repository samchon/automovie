import type {
  IAutoMovieModelCouplingLinkage,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** A limited swing keeps the stated points the same distance apart. */
export function declareCouplingSwing(
  pair: AutoMovieArchetypeCoupling.IPair,
  ends: IAutoMovieModelDeclaration.IBind<
    Pick<IAutoMovieModelCouplingLinkage, "point" | "against" | "along" | "within">,
    string
  >,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCouplingLinkage, string> {
  return {
    type: "linkage",
    id: pair.id,
    leader: { of: pair.leader },
    follower: { of: pair.follower },
    ...ends,
  };
}
