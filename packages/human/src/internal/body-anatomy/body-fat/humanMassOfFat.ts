import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_BODY_ANATOMY_MEAN_AGE } from "../body-anatomy/HUMAN_BODY_ANATOMY_MEAN_AGE";

/**
 * The mass of a person of whom the share of fat is known, kg: the body mass index that the
 * share implies (Deurenberg et al. 1991, Br. J. Nutr. 65(2):105-114: percent fat = 1.2 BMI
 * + 0.23 age - 10.8 male - 5.4), at the person's own age, else the mean age of the survey.
 *
 * @param percentage Body fat, percent of the mass.
 * @param stature Stature, mm.
 * @param age Age, years.
 */
export function humanMassOfFat(
  percentage: number,
  sex: AutoMovieHumanSex,
  stature: number,
  age: number = HUMAN_BODY_ANATOMY_MEAN_AGE[sex === "male" ? 1 : 0],
): number {
  const index: number = (percentage - 0.23 * age +
    (sex === "male" ? 10.8 : 0) +
    5.4) /
    1.2;
  return (index * stature * stature) / 1e6;
}
