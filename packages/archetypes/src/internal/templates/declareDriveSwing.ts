import type {
  IAutoMovieModelCouplingLinkage,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrive } from "../../templates/AutoMovieArchetypeDrive";

/** A limited swing keeps the stated points the same distance apart. */
export function declareDriveSwing(
  pair: AutoMovieArchetypeDrive.IPair,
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
