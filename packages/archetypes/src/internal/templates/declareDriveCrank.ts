import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingRod,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrive } from "../../templates/AutoMovieArchetypeDrive";

/** A full revolution uses a rod. Use swing for a linkage limited by its end positions. */
export function declareDriveCrank(
  pair: AutoMovieArchetypeDrive.IPair,
  sizes: IAutoMovieModelDeclaration.IBind<
    Pick<IAutoMovieRigCouplingRod, "crank" | "rod" | "offset" | "dead">,
    string
  >,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingRod, string> {
  return {
    type: "rod",
    id: pair.id,
    leader: { of: pair.leader },
    follower: { of: pair.follower },
    ...sizes,
  };
}
