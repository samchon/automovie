import type { IHumanLegStrength } from "./IHumanLegStrength";

/**
 * The measured age group nearest to an age in years, and whether the age lies in it.
 *
 * Nobody measured the ages before 18 and from 26 to 54, so the group whose border is closer
 * stands for them. An unknown age takes the youngest group.
 */
export function humanLegAges(
  age: number | undefined,
): { readonly group: keyof IHumanLegStrength.IAges; readonly measured: boolean } {
  if (age === undefined) return { group: "from18to25", measured: false };
  // Completed years, so a person of 65 is one up to the next birthday.
  if (age > 65) return { group: "over65", measured: true };
  return age < (25 + 55) / 2
    ? { group: "from18to25", measured: age >= 18 && age <= 25 }
    : { group: "from55to65", measured: age >= 55 };
}
