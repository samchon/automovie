import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCanonicalBodyVector } from "./humanCanonicalBodyVector";

describe("humanCanonicalBodyVector", () => {
  test("reads a tuple's three entries as x, y and z", () => {
    assert.deepEqual(humanCanonicalBodyVector([0.1, -2, 3.5]), { x: 0.1, y: -2, z: 3.5 });
  });
});
