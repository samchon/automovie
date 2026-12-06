import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normalizationScale } from "./normalizationScale";

describe("normalizationScale", () => {
  test("returns the largest magnitude only when it is extreme", () => {
    assert.equal(normalizationScale({ x: 1, y: -3, z: 2 }), 0);
    assert.equal(normalizationScale({ x: 1, y: -(2 ** 600), z: 2 }), 2 ** 600);
    assert.equal(normalizationScale({ x: 2 ** -600, y: 0, z: -0 }), 2 ** -600);
    assert.equal(normalizationScale({ x: 0, y: 0, z: 0 }), 0);
  });
});
