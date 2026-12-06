import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { cut } from "./cut";

describe("cut", () => {
  it("interpolates where the signed distances change sign", () => {
    // Distances 1 and -3 cross a quarter of the way from s to e.
    assert.deepEqual(cut({ x: 0, y: 0 }, { x: 4, y: 8 }, 1, -3), { x: 1, y: 2 });
  });
});
