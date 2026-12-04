import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { MEAN_AGE } from "./MEAN_AGE";
import { BMI } from "./BMI";

export function adiposity(measures: IAutoMovieHumanBodyMeasures): number {
  const k: 0 | 1 = measures.sex === "female" ? 0 : 1;
  const bmi: number =
    (measures.bodyFatPercentage - 0.23 * MEAN_AGE[k] + 10.8 * k + 5.4) / 1.2;
  return Math.max(-1, Math.min(1, (bmi - BMI[k][0]) / BMI[k][1] / 2.326));
}
