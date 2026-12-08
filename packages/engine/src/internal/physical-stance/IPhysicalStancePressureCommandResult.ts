import type { AutoMovieEnginePhysicalStancePressure } from "../../physics/AutoMovieEnginePhysicalStancePressure";

export interface IPhysicalStancePressureCommandResult {
  pressure?: NonNullable<AutoMovieEnginePhysicalStancePressure.IObjective["pressure"]>;
}
