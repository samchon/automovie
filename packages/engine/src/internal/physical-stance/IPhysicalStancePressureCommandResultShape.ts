import type { AutoMovieEnginePhysicalStancePressure } from "../../physics/AutoMovieEnginePhysicalStancePressure";

export interface IPhysicalStancePressureCommandResultShape {
  pressure: NonNullable<AutoMovieEnginePhysicalStancePressure.IObjective["pressure"]>;
}
