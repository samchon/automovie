import type { IAutoMovieRigCouplingRod } from "@automovie/interface";
import type { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";

/** A full revolution uses a rod. Use swing for a linkage limited by its end positions. */
export function declareDriveCrank(pair: Drive.IPair, sizes: Pick<IAutoMovieRigCouplingRod, "crank" | "rod" | "offset" | "dead">): IAutoMovieRigCouplingRod {
  return { type: "rod", id: pair.id, leader: { of: pair.leader }, follower: { of: pair.follower }, ...sizes };
}
