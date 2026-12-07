import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import { prepareFirstAtOrAfter } from "../keyframes/keyframeSearch/prepareFirstAtOrAfter";
import type { IPhysicalTrackingForecast } from "./IPhysicalTrackingForecast";

/**
 * Prepare the saturation forecasts of each completed step, read at a step's
 * exact time.
 */
export function preparePhysicalTrackingForecasts(
  bodies: readonly { id: string; joints: readonly { id: string }[] }[],
  diagnostics: readonly IAutoMoviePhysicalSimulationInput.IDiagnostic[],
): (t: number) => IPhysicalTrackingForecast["saturation"] | undefined {
  const forecasts: IPhysicalTrackingForecast[] = [];
  const ordered: IAutoMoviePhysicalSimulationInput.IDiagnostic[] = [
    ...diagnostics,
  ].sort(
    (
      left: IAutoMoviePhysicalSimulationInput.IDiagnostic,
      right: IAutoMoviePhysicalSimulationInput.IDiagnostic,
    ): number => left.time - right.time,
  );
  for (const entry of ordered) {
    let forecast: IPhysicalTrackingForecast | undefined = forecasts.at(-1);
    if (forecast?.time !== entry.time) {
      forecast = { time: entry.time, saturation: [] };
      forecasts.push(forecast);
    }
    for (const [body, candidate] of bodies.entries()) {
      if (candidate.id !== entry.body) continue;
      for (const [place, joint] of candidate.joints.entries())
        if (joint.id === entry.joint)
          (forecast.saturation[body] ??= [])[place] = entry.saturated;
    }
  }
  const first: (t: number) => number = prepareFirstAtOrAfter(
    forecasts.length,
    (index: number): number => forecasts[index]!.time,
  );
  return (t: number): IPhysicalTrackingForecast["saturation"] | undefined => {
    const forecast: IPhysicalTrackingForecast | undefined = forecasts[first(t)];
    return forecast?.time === t ? forecast.saturation : undefined;
  };
}
