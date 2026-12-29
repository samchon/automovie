import type { IAutoMovieRigCouplingLatch } from "@automovie/interface";
import type { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";

/** A brake holds its follower wherever it stands. */
export function declareDriveBrake(pair: Drive.IPair, free: IAutoMovieRigCouplingLatch["free"]): IAutoMovieRigCouplingLatch {
  return { type: "latch", id: pair.id, locked: { of: pair.follower }, by: { of: pair.leader }, free };
}
