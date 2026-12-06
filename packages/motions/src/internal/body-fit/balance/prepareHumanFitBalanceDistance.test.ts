import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitBalanceDistance } from "./prepareHumanFitBalanceDistance";

describe("prepareHumanFitBalanceDistance", () => {
  const distance = prepareHumanFitBalanceDistance({ x: 1, z: 1 }, { x: 0.6, z: 0.8 });

  test("is the signed floor distance of a point along the normal from the anchor", () => {
    assert.ok(Math.abs(distance({ x: 1.6, y: 9, z: 1.8 }) - 1) < 1e-15);
    assert.equal(distance({ x: 1, y: 0, z: 1 }), 0);
    assert.ok(distance({ x: 0, y: 0, z: 0 }) < 0);
  });

  test("is nought along the line through the anchor", () => {
    assert.ok(Math.abs(distance({ x: 1 + 0.8 * 2, y: 0, z: 1 - 0.6 * 2 })) < 1e-15);
  });
});
