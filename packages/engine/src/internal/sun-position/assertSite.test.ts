import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSolveSunPosition } from "@automovie/interface";
import { assertSite } from "./assertSite";

function site(utc: Partial<IAutoMovieSolveSunPosition.IUtc>, latitude: number = 0): IAutoMovieSolveSunPosition.IProps {
  return {
    latitude,
    longitude: 0,
    utc: { year: 2025, month: 3, day: 20, hour: 12, minute: 0, second: 0, ...utc },
  };
}

describe("assertSite", (): void => {
  test("admits a leap day, a leap second and the polar latitudes", (): void => {
    assertSite(site({ year: 2024, month: 2, day: 29 }), 1013.25, 10);
    assertSite(site({ year: 2000, month: 2, day: 29 }), 1013.25, 10);
    assertSite(site({ second: 60 }, 90), 1013.25, 10);
    assertSite(site({}, -90), 1013.25, 10);
  });

  test("refuses each out-of-domain field, naming it", (): void => {
    const cases: [IAutoMovieSolveSunPosition.IProps, number, number, RegExp][] = [
      [site({}, 91), 1013.25, 10, /latitude/],
      [site({}), 0, 10, /pressure/],
      [site({}), 1013.25, -273.15, /temperature/],
      [site({ year: 2025.5 }), 1013.25, 10, /utc\.year/],
      [site({ year: -4713 }), 1013.25, 10, /utc\.year/],
      [site({ month: 13 }), 1013.25, 10, /utc\.month/],
      [site({ year: 1900, month: 2, day: 29 }), 1013.25, 10, /utc\.day/],
      [site({ month: 4, day: 31 }), 1013.25, 10, /utc\.day/],
      [site({ hour: 24 }), 1013.25, 10, /utc\.hour/],
      [site({ minute: 60 }), 1013.25, 10, /utc\.minute/],
      [site({ second: 60.5 }), 1013.25, 10, /utc\.second/],
    ];
    for (const [props, pressure, temperature, message] of cases)
      assert.throws((): void => assertSite(props, pressure, temperature), message);
  });
});
