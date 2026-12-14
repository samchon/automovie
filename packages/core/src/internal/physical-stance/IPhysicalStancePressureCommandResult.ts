import type { AutoMovieCorePhysicalStancePressure } from "../../physics/AutoMovieCorePhysicalStancePressure";

export interface IPhysicalStancePressureCommandResult {
  pressure?: NonNullable<AutoMovieCorePhysicalStancePressure.IObjective["pressure"]>;
}
