import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkFeatureProfileDome } from "./humanTrunkFeatureProfileDome";

test("Feature dome is one at its apex and zero from its rim out", () => {
  assert.equal(humanTrunkFeatureProfileDome(0, 0.3), 1);
  assert.equal(humanTrunkFeatureProfileDome(1, 0.3), 0);
  assert.equal(humanTrunkFeatureProfileDome(2, 0.3), 0);
});

test("Feature dome's apex has the curvature of the spherical cap of its aspect", () => {
  // Height h over base radius b: the cap's apex curvature is 2 h / (b^2 + h^2).
  const b: number = 60;
  const h: number = 25;
  const e: number = 1e-4;
  const f = (r: number): number => h * humanTrunkFeatureProfileDome(r / b, h / b);
  const second: number = (2 * (f(e) - f(0))) / (e * e);
  assert.ok(Math.abs(-second - (2 * h) / (b * b + h * h)) < 1e-6);
});

test("Feature dome falls monotonically from apex to rim", () => {
  let last: number = humanTrunkFeatureProfileDome(0, 2);
  for (let i: number = 1; i <= 100; i++) {
    const v: number = humanTrunkFeatureProfileDome(i / 100, 2);
    assert.ok(v <= last);
    last = v;
  }
});
