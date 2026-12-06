import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { equals } from "./equals";

describe("equals", () => {
  test("compares components exactly, with signed zeros equal", () => {
    assert.equal(equals({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 3 }), true);
    assert.equal(equals({ x: 0, y: 0, z: 0 }, { x: -0, y: 0, z: 0 }), true);
    assert.equal(equals({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 3 + 2 ** -50 }), false);
    assert.equal(equals({ x: NaN, y: 0, z: 0 }, { x: NaN, y: 0, z: 0 }), false);
  });
});
