import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieModelProducts,
} from "@automovie/interface";

/** Preserve the observed and estimated values without filling unmeasured sites. */
export function humanSkinMeasurements(
  body: IAutoMovieModelProducts.IAnthropometry,
): IAutoMovieHumanBodyAnatomy {
  const values: [string, number | string][] = [];
  for (const [name, measurement] of Object.entries(body))
    if (measurement.type !== "missing") values.push([name, measurement.value]);
  return Object.fromEntries(values);
}
