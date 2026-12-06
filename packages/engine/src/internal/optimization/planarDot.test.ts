import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planarDot } from "./planarDot";

describe("planarDot", () => {
  test("sums the coordinate products", () => {
    assert.equal(planarDot({ x: 3, y: 2 }, { x: 1, y: 4 }), 11);
    assert.equal(planarDot({ x: 1, y: 0 }, { x: 0, y: 1 }), 0);
  });
});
