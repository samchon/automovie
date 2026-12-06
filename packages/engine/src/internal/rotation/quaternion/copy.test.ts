import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { copy } from "./copy";

describe("copy", () => {
  test("returns an equal, separate record", () => {
    const q = { x: 1, y: -0, z: 3, w: 4 };
    const out = copy(q);
    assert.deepEqual(out, q);
    assert.notEqual(out, q);
  });
});
