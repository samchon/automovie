import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solveSunPosition } from "./solveSunPosition";

describe("solveSunPosition", (): void => {
  test("matches the Reda and Andreas (2004) SPA example within 0.02 degrees", (): void => {
    // NREL/TP-560-34302, appendix A.5: Golden, Colorado, 2003-10-17 19:30:30 UTC.
    const position = solveSunPosition({
      latitude: 39.742476,
      longitude: -105.1786,
      elevation: 1830.14,
      pressure: 820,
      temperature: 11,
      utc: { year: 2003, month: 10, day: 17, hour: 19, minute: 30, second: 30 },
    });
    assert.ok(Math.abs(position.zenith - 50.11162) < 0.02);
    assert.ok(Math.abs(position.azimuth - 194.34024) < 0.02);
    assert.ok(Math.abs(position.elevation - (90 - position.zenith)) < 1e-12);
  });

  test("puts the equinox noon sun near the equator's zenith", (): void => {
    const position = solveSunPosition({
      latitude: 0,
      longitude: 0,
      utc: { year: 2025, month: 3, day: 20, hour: 12, minute: 0, second: 0 },
    });
    assert.ok(position.zenith >= 0 && position.zenith < 3);
  });

  test("applies refraction above its cutoff and none well below the horizon", (): void => {
    function elevation(hour: number, pressure: number): number {
      return solveSunPosition({
        latitude: 0,
        longitude: 0,
        pressure,
        utc: { year: 2025, month: 3, day: 20, hour, minute: 0, second: 0 },
      }).elevation;
    }
    // At 19:00 UTC the sun is about 15 degrees below the horizon at 0 N 0 E.
    assert.ok(elevation(19, 1013.25) < 0);
    assert.equal(elevation(19, 506.625), elevation(19, 1013.25));
    // Refraction scales with pressure, so halving it lowers a sun at 30 degrees.
    assert.ok(elevation(14, 506.625) < elevation(14, 1013.25));
  });

  test("treats a full longitude turn and a leap second as the same instant", (): void => {
    function at(longitude: number, minute: number, second: number): number {
      return solveSunPosition({
        latitude: 10,
        longitude,
        utc: { year: 2025, month: 6, day: 1, hour: 10, minute, second },
      }).elevation;
    }
    assert.ok(Math.abs(at(375, 30, 30.25) - at(15, 30, 30.25)) < 1e-9);
    assert.ok(Math.abs(at(15, 30, 60) - at(15, 31, 0)) < 1e-9);
  });

  test("refuses an invalid site before solving", (): void => {
    assert.throws(
      (): unknown => solveSunPosition({ latitude: 91, longitude: 0, utc: { year: 2025, month: 1, day: 1, hour: 0, minute: 0, second: 0 } }),
      /latitude/,
    );
  });
});
