import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tensionOwnCoefficient } from "./tensionOwnCoefficient";

describe("tensionOwnCoefficient", () => {
  test("is the cubic spline's h / 3 below the tension threshold", () => {
    assert.equal(tensionOwnCoefficient(3, 0), 1);
    assert.equal(tensionOwnCoefficient(3, 0.5e-4), 1);
  });

  test("is coth(1) - 1 for a unit segment at tension 1", () => {
    // coth(1) = 1.3130352854993313036...
    assert.ok(
      Math.abs(tensionOwnCoefficient(1, 1) - 0.3130352854993313) <= 1e-15,
    );
    assert.ok(
      Math.abs(tensionOwnCoefficient(2, 1) - 2 * 0.3130352854993313) <= 1e-15,
    );
  });

  test("approaches h / 3 by its series at small tension", () => {
    // coth(t) / t - 1 / t^2 = 1/3 - t^2/45 + 2 t^4/945 - ...
    const tension: number = 0.01;
    const series: number =
      1 / 3 - (tension * tension) / 45 + (2 * tension ** 4) / 945;
    assert.ok(Math.abs(tensionOwnCoefficient(1, tension) - series) <= 1e-9);
  });
});
