import type { IAutoMovieStagingMeasure } from "@automovie/interface";

/** Whether a measure, or the one whose rate it is, hangs on what relations pass. */
export function readsForce(measure: IAutoMovieStagingMeasure): boolean {
  let current: IAutoMovieStagingMeasure = measure;
  while (current.type === "rate") current = current.of;
  return current.type === "load" ||
    current.type === "effort" ||
    current.type === "power";
}
