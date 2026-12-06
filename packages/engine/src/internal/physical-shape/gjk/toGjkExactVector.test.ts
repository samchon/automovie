import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { toGjkExactVector } from "./toGjkExactVector";

describe("toGjkExactVector", () => {
  it("encloses each component in its own point interval", () => {
    assert.deepEqual(toGjkExactVector({ x: 0.1, y: -0, z: Infinity }), [[0.1, 0.1], [-0, -0], [Infinity, Infinity]]);
    assert.ok(Object.is(toGjkExactVector({ x: 0, y: -0, z: 0 })[1][0], -0));
  });
});
