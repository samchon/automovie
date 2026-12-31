import type {
  IAutoMovieModelCouplingStroke,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrive } from "../../templates/AutoMovieArchetypeDrive";

/** Both coordinates go their whole ways from 0 together. */
export function declareDriveStroke(
  { id, leader, follower }: AutoMovieArchetypeDrive.IPair,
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
