import type { IAutoMovieStagingMeasure } from "@automovie/interface";

/** Whether a measure, or the one whose rate it is, hangs on what relations pass. */
export function readsForce(measure: IAutoMovieStagingMeasure): boolean {
  if (measure.type === "rate") return readsForce(measure.of);
  return measure.type === "load" ||
    measure.type === "effort" ||
    measure.type === "power";
}
