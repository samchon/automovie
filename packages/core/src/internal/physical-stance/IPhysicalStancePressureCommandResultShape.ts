import type { AutoMovieCorePhysicalStancePressure } from "../../physics/contact/AutoMovieCorePhysicalStancePressure";

export interface IPhysicalStancePressureCommandResultShape {
  pressure: NonNullable<AutoMovieCorePhysicalStancePressure.IObjective["pressure"]>;
}
