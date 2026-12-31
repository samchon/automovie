import type { IAutoMovieRigCouplingSum } from "@automovie/interface";
import type { AutoMovieArchetypeDrive } from "../../templates/AutoMovieArchetypeDrive";

/** Two external gears turn in opposite directions. */
export function declareDriveGear(pair: AutoMovieArchetypeDrive.IPair, driverTeeth: number, drivenTeeth: number): IAutoMovieRigCouplingSum {
  return {
    type: "sum", id: pair.id,
    terms: [
      { coordinate: { of: pair.follower }, factor: drivenTeeth, count: true },
      { coordinate: { of: pair.leader }, factor: driverTeeth, count: true },
    ],
    range: { least: 0, most: 0 },
  };
}
