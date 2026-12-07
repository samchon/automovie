import { CALIBRATION } from "./CALIBRATION";

export function incidentEv100(lux: number): number {
  if (lux <= 0)
    throw new Error(
      `autoMovieIncidentEv100: lux must be above zero, got ${lux}.`,
    );
  return Math.log2((lux * 100) / CALIBRATION);
}
