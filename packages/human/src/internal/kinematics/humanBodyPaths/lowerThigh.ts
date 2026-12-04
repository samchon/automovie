import { LOWER_THIGH_MODEL } from "./LOWER_THIGH_MODEL";
import { ANSUR_II_AGE } from "./ANSUR_II_AGE";

export function lowerThigh(
  male: 0 | 1,
  stature: number,
  fat: number,
): number {
  const m: (typeof LOWER_THIGH_MODEL)[number] = LOWER_THIGH_MODEL[male];
  const age: number = ANSUR_II_AGE[male];
  const bmi: number = Math.min(
    40,
    Math.max(17, (fat - 0.23 * age + 10.8 * male + 5.4) / 1.2),
  );
  return m.a + m.stature * stature + m.bmi * bmi + m.age * age;
}
