import type { IAutoMovieSolveSunPosition } from "@automovie/interface";
import { integerWithin } from "./integerWithin";

/*
 * Refuse a site, instant or atmosphere outside the solver's domain, naming the
 * field.
 */
export function assertSite(
  props: IAutoMovieSolveSunPosition.IProps,
  pressure: number,
  temperature: number,
): void {
  const utc: IAutoMovieSolveSunPosition.IUtc = props.utc;
  const leap: boolean =
    (utc.year % 4 === 0 && utc.year % 100 !== 0) || utc.year % 400 === 0;
  const length: number =
    utc.month === 2
      ? leap
        ? 29
        : 28
      : [4, 6, 9, 11].includes(utc.month)
        ? 30
        : 31;
  const checks: [boolean, string][] = [
    [
      Math.abs(props.latitude) <= 90,
      "latitude must be within [-90, 90] degrees",
    ],
    [pressure > 0, "pressure must be above zero"],
    [temperature > -273.15, "temperature must be above -273.15"],
    [
      Number.isInteger(utc.year) && utc.year >= -4712,
      "utc.year must be an integer at or above -4712",
    ],
    [integerWithin(utc.month, 1, 12), "utc.month must be an integer 1 to 12"],
    [
      integerWithin(utc.month, 1, 12) && integerWithin(utc.day, 1, length),
      "utc.day must be an integer within the month",
    ],
    [integerWithin(utc.hour, 0, 23), "utc.hour must be an integer 0 to 23"],
    [
      integerWithin(utc.minute, 0, 59),
      "utc.minute must be an integer 0 to 59",
    ],
    [utc.second >= 0 && utc.second <= 60, "utc.second must be within [0, 60]"],
  ];
  for (const [valid, message] of checks)
    if (!valid) throw new Error(`solveAutoMovieSunPosition: ${message}.`);
}
