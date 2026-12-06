import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { received } from "./received";

describe("received", () => {
  it("reads the normal share along the side's sign, never negative", () => {
    const normal = { x: 0, y: 1, z: 0 };
    assert.equal(received({ x: 5, y: 2, z: 0 }, normal, 1), 2);
    assert.equal(received({ x: 5, y: 2, z: 0 }, normal, -1), 0);
    assert.equal(received({ x: 0, y: -3, z: 0 }, normal, -1), 3);
    assert.equal(received(null, normal, 1), 0);
  });
});
