import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { cross } from "./cross";

describe("cross", () => {
  it("returns twice the signed triangle area, positive on the left", () => {
    // The right triangle (0,0) (2,0) (0,3) has area 3.
    assert.equal(cross({ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 3 }), 6);
    assert.equal(cross({ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: -3 }), -6);
    assert.equal(cross({ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 5, y: 0 }), 0);
  });
});
