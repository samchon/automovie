import type {
  AutoMovieHumanSex,
  IAutoMovieHumanInput,
} from "@automovie/interface";

import { estimateHumanMeasures } from "./estimateHumanMeasures";
import { prepareHumanMeasureSystem } from "./prepareHumanMeasureSystem";
import { readHumanMeasures } from "./readHumanMeasures";

/** The first estimate for a mass derived from stature. A stated measure is its own estimate. */
export function readHumanStature(
  params: Pick<IAutoMovieHumanInput.IParameters, "body" | "head" | "extremities">, sex: AutoMovieHumanSex,
): number {
  const { anatomy, ageYears } = params.body;
  if (Object.hasOwn(anatomy, "stature")) {
    const { stature } = anatomy;
    if (typeof stature === "number" && stature > 0 && stature < Infinity)
      return stature;
  }
  const system = prepareHumanMeasureSystem();
  return estimateHumanMeasures(
    readHumanMeasures(params, { system }),
    sex,
    ageYears,
    system,
    ["stature"],
  ).stature.value;
}
