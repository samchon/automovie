import type { IAutoMovieRigCouplingSum } from "@automovie/interface";
import { declareDrive } from "./declareDrive";
import type { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";

/** Two external gears turn in opposite directions. */
export function declareDriveGear(pair: Drive.IPair, driverTeeth: number, drivenTeeth: number): IAutoMovieRigCouplingSum {
  return declareDrive(pair, -driverTeeth / drivenTeeth, 0);
}
