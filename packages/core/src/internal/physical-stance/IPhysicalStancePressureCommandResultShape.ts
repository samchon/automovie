import type { AutoMovieCorePhysicalStancePressure } from "../../physics/AutoMovieCorePhysicalStancePressure";

export interface IPhysicalStancePressureCommandResultShape {
  pressure: NonNullable<AutoMovieCorePhysicalStancePressure.IObjective["pressure"]>;
}
