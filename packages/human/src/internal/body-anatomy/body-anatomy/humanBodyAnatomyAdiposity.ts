import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_BODY_ANATOMY_BMI } from "./HUMAN_BODY_ANATOMY_BMI";
import { HUMAN_BODY_ANATOMY_MEAN_AGE } from "./HUMAN_BODY_ANATOMY_MEAN_AGE";

/**
 * The construction's adiposity coordinate of a person, from the measured fat
 * percentage: the body mass index the percentage implies by Deurenberg et
 * al.'s relation (1991, Br J Nutr 65(2):105-114: percent fat = 1.2 BMI +
 * 0.23 age - 10.8 male - 5.4), at ANSUR 1988's mean age of the sex, as a z
 * score on ANSUR 1988's BMI distribution of the sex over 2.326, clamped to
 * the unit range: the survey the population ends are drawn from, so an end
 * at the 1st or 99th BMI percentile stands at minus or plus 1.
 *
 * @param measures The person's resolved measures.
 * @returns Adiposity coordinate, -1 to 1.
 */
export function humanBodyAnatomyAdiposity(
  measures: IAutoMovieHumanBodyMeasures,
): number {
  const k: 0 | 1 = measures.sex === "female" ? 0 : 1;
  const bmi: number =
    (measures.bodyFatPercentage - 0.23 * HUMAN_BODY_ANATOMY_MEAN_AGE[k] +
      10.8 * k +
      5.4) /
      1.2;
  return Math.max(
    -1,
    Math.min(
      1,
      (bmi - HUMAN_BODY_ANATOMY_BMI[k][0]) / HUMAN_BODY_ANATOMY_BMI[k][1] / 2.326,
    ),
  );
}
