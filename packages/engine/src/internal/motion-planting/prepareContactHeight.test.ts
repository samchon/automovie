import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareContactHeight } from "./prepareContactHeight";

describe("prepareContactHeight", () => {
  const height = prepareContactHeight(1, (x: number) => 0.1 * x, 0.02);
  const at = (x: number, y: number) => [undefined, { worldPosition: { x, y, z: 0 } }];
  test("returns the ground height under a foot within the tolerance", () => {
    assert.equal(height(at(1, 0.12)), 0.1);
    assert.equal(height(at(1, 0.05)), 0.1);
  });
  test("returns null for a raised or missing foot", () => {
    assert.equal(height(at(1, 0.13)), null);
    assert.equal(height([]), null);
  });
});
