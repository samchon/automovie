import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tensionAcrossCoefficient } from "./tensionAcrossCoefficient";

describe("tensionAcrossCoefficient", () => {
  test("is the cubic spline's h / 6 below the tension threshold", () => {
    assert.equal(tensionAcrossCoefficient(3, 0), 0.5);
    assert.equal(tensionAcrossCoefficient(3, 0.5e-4), 0.5);
  });

  test("is 1 - csch(1) for a unit segment at tension 1", () => {
    // csch(1) = 0.8509181282393215451...
    assert.ok(
      Math.abs(tensionAcrossCoefficient(1, 1) - 0.1490818717606785) <= 1e-15,
    );
  });

  test("approaches h / 6 by its series at small tension", () => {
    // 1 / t^2 - 1 / (t sinh t) = 1/6 - 7 t^2/360 + 31 t^4/15120 - ...
    const tension: number = 0.01;
    const series: number =
      1 / 6 - (7 * tension * tension) / 360 + (31 * tension ** 4) / 15120;
    assert.ok(
      Math.abs(tensionAcrossCoefficient(2, tension) - 2 * series) <= 1e-9,
    );
  });
});
