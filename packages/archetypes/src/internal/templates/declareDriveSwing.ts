import type { IAutoMovieModelCouplingLinkage } from "@automovie/interface";
import type { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";

/** A limited swing keeps the stated points the same distance apart. */
export function declareDriveSwing(pair: Drive.IPair, ends: Pick<IAutoMovieModelCouplingLinkage, "point" | "against" | "along" | "within">): IAutoMovieModelCouplingLinkage {
  return { type: "linkage", id: pair.id, leader: { of: pair.leader }, follower: { of: pair.follower }, ...ends };
}
