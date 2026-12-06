import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { unit } from "./unit";

describe("unit", () => {
  test("accepts unit vectors to rounding and refuses others", () => {
    assert.equal(unit({ x: 1, y: 0, z: 0 }), true);
    assert.equal(unit({ x: 0.6, y: 0.8, z: 0 }), true);
    assert.equal(unit({ x: 1 + 1e-12, y: 0, z: 0 }), true);
    assert.equal(unit({ x: 1, y: 1, z: 0 }), false);
    assert.equal(unit({ x: 0, y: 0, z: 0 }), false);
  });
});
