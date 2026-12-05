import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkFeatureProfileRho } from "./humanTrunkFeatureProfileRho";

test("Feature footprint radius is one on each half ellipse's rim", () => {
  assert.equal(humanTrunkFeatureProfileRho(30, 0, 30, 20, 50), 1);
  assert.equal(humanTrunkFeatureProfileRho(0, -20, 30, 20, 50), 1);
  assert.equal(humanTrunkFeatureProfileRho(0, 50, 30, 20, 50), 1);
  assert.ok(Math.abs(humanTrunkFeatureProfileRho(18, -16, 30, 20, 50) - 1) < 1e-15);
});

test("Feature footprint radius scales each half by its own reach", () => {
  assert.equal(humanTrunkFeatureProfileRho(0, 10, 30, 20, 50), 0.2);
  assert.equal(humanTrunkFeatureProfileRho(0, -10, 30, 20, 50), 0.5);
  assert.equal(humanTrunkFeatureProfileRho(-15, 0, 30, 20, 50), 0.5);
});
