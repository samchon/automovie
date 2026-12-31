import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingLatch,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** A brake holds its follower wherever it stands. */
export function declareCouplingBrake(
  pair: AutoMovieArchetypeCoupling.IPair,
  free: IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingLatch["free"], string>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingLatch, string> {
  return {
    type: "latch",
    id: pair.id,
    locked: { of: pair.follower },
    by: { of: pair.leader },
    free,
  };
}
