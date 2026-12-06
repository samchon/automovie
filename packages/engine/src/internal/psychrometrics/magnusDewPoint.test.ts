import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { magnusDewPoint } from "./magnusDewPoint";

// Magnus form with Sonntag (1990) coefficients a = 17.62, b = 243.12 C.
describe("magnusDewPoint", (): void => {
  test("equals the dry-bulb temperature at saturation", (): void => {
    for (const temperature of [-20, 0, 25, 40]) assert.ok(Math.abs(magnusDewPoint(temperature, 1) - temperature) < 1e-12);
  });

  test("matches the closed form at 20 C and 50 % humidity", (): void => {
    const gamma: number = Math.log(0.5) + (17.62 * 20) / (243.12 + 20);
    const expected: number = (243.12 * gamma) / (17.62 - gamma);
    assert.ok(Math.abs(magnusDewPoint(20, 0.5) - expected) < 1e-12);
    // About 9.3 C, the tabulated psychrometric value.
    assert.ok(Math.abs(magnusDewPoint(20, 0.5) - 9.26) < 0.05);
  });

  test("falls as humidity falls", (): void => {
    assert.ok(magnusDewPoint(20, 0.3) < magnusDewPoint(20, 0.6));
  });

  test("refuses humidity outside (0, 1]", (): void => {
    assert.throws((): number => magnusDewPoint(20, 0), /relative humidity/);
    assert.throws((): number => magnusDewPoint(20, 1.01), /relative humidity/);
  });
});
