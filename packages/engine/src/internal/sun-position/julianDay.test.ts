import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { julianDay } from "./julianDay";

// Meeus, Astronomical Algorithms (2nd ed.), chapter 7 and its table 7.a.
describe("julianDay", (): void => {
  test("matches Meeus's tabulated Gregorian dates", (): void => {
    const cases: [number, number, number, number, number][] = [
      [2000, 1, 1, 12, 2451545.0],
      [1999, 1, 1, 0, 2451179.5],
      [1987, 1, 27, 0, 2446822.5],
      [1987, 6, 19, 12, 2446966.0],
      [1988, 1, 27, 0, 2447187.5],
      [1988, 6, 19, 12, 2447332.0],
      [1900, 1, 1, 0, 2415020.5],
      [1600, 1, 1, 0, 2305447.5],
      [1600, 12, 31, 0, 2305812.5],
    ];
    for (const [year, month, day, hour, expected] of cases)
      assert.equal(julianDay({ year, month, day, hour, minute: 0, second: 0 }), expected);
  });

  test("adds the time of day as a fraction of a day", (): void => {
    const noon: number = julianDay({ year: 2000, month: 1, day: 1, hour: 12, minute: 0, second: 0 });
    const later: number = julianDay({ year: 2000, month: 1, day: 1, hour: 18, minute: 30, second: 36 });
    assert.ok(Math.abs(later - noon - (6.51 / 24)) < 1e-9);
  });

  test("a leap second counts as the next minute", (): void => {
    const sixty: number = julianDay({ year: 2016, month: 12, day: 31, hour: 23, minute: 58, second: 60 });
    const next: number = julianDay({ year: 2016, month: 12, day: 31, hour: 23, minute: 59, second: 0 });
    assert.ok(Math.abs(sixty - next) < 1e-9);
  });
});
