import type { AutoMovieCorePhysicalStancePressure } from "../../physics/contact/AutoMovieCorePhysicalStancePressure";

export interface IPhysicalStancePressureCommandResult {
  pressure?: NonNullable<AutoMovieCorePhysicalStancePressure.IObjective["pressure"]>;
}
