import { HUMAN_BODY_PATHS_ANSUR_II_AGE } from "./HUMAN_BODY_PATHS_ANSUR_II_AGE";
import { HUMAN_BODY_PATHS_LOWER_THIGH_MODEL } from "./HUMAN_BODY_PATHS_LOWER_THIGH_MODEL";

/**
 * The lower thigh circumference's default: model B at the body mass index
 * the person's fat percentage implies by Deurenberg et al.'s relation
 * (1991, Br J Nutr 65(2):105-114: percent fat = 1.2 BMI + 0.23 age - 10.8
 * male - 5.4), held in the fit's 17 to 40 kg/m2, at ANSUR II's mean age.
 *
 * @param male 0 for a woman, 1 for a man.
 * @param stature Stature, mm.
 * @param fat Body fat percentage.
 * @returns The girth, mm.
 */
export function humanBodyPathsLowerThigh(
  male: 0 | 1,
  stature: number,
  fat: number,
): number {
  const m: (typeof HUMAN_BODY_PATHS_LOWER_THIGH_MODEL)[number] = HUMAN_BODY_PATHS_LOWER_THIGH_MODEL[male];
  const age: number = HUMAN_BODY_PATHS_ANSUR_II_AGE[male];
  const bmi: number = Math.min(
    40,
    Math.max(17, (fat - 0.23 * age + 10.8 * male + 5.4) / 1.2),
  );
  return m.a + m.stature * stature + m.bmi * bmi + m.age * age;
}
