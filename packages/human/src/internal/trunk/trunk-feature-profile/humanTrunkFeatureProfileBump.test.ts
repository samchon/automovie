import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkFeatureProfileBump } from "./humanTrunkFeatureProfileBump";

test("Feature bump is one at its centre and zero from its rim out", () => {
  assert.equal(humanTrunkFeatureProfileBump(0), 1);
  assert.equal(humanTrunkFeatureProfileBump(1), 0);
  assert.equal(humanTrunkFeatureProfileBump(3), 0);
  assert.equal(humanTrunkFeatureProfileBump(0.5), 0.75 ** 3);
});

test("Feature bump meets the wall with zero slope and curvature", () => {
  const e: number = 1e-4;
  const f = humanTrunkFeatureProfileBump;
  const slope: number = (f(1) - f(1 - e)) / e;
  const curvature: number = (f(1) - 2 * f(1 - e) + f(1 - 2 * e)) / (e * e);
  assert.ok(Math.abs(slope) < 1e-6);
  assert.ok(Math.abs(curvature) < 1e-2);
});
