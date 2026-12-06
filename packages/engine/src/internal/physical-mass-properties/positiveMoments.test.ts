import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { positiveMoments } from "./positiveMoments";

describe("positiveMoments", () => {
  it("accepts only three strictly positive moments", () => {
    assert.equal(positiveMoments({ x: 1, y: 2, z: 3 }), true);
    assert.equal(positiveMoments({ x: 1, y: 0, z: 3 }), false);
    assert.equal(positiveMoments({ x: 1, y: 2, z: -3 }), false);
  });
});
