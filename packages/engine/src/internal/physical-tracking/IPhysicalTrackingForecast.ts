import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

/** One completed step's saturation forecasts, by body then joint place. */
export interface IPhysicalTrackingForecast {
  time: number;
  saturation: (
    | IAutoMoviePhysicalSimulationInput.IDiagnostic["saturated"]
    | undefined
  )[][];
}
