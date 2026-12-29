import type { IAutoMovieRigCouplingTable } from "@automovie/interface";
import type { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";

/** A ratchet advances by one signed pitch per working stroke. */
export function declareDriveStep(pair: Drive.IPair, stroke: number, pitch: number): IAutoMovieRigCouplingTable {
  return {
    type: "table", id: pair.id, leader: { of: pair.leader }, follower: { of: pair.follower },
    rows: [{ leader: 0, follower: 0 }, { leader: stroke, follower: pitch }],
    oneWay: { toward: pitch < 0 ? "smaller" : "greater", pitch: Math.abs(pitch) },
  };
}
