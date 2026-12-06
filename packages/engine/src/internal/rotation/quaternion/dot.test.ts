import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { dot } from "./dot";

describe("dot", () => {
  test("sums the four component products", () => {
    assert.equal(dot({ x: 1, y: 2, z: 3, w: 4 }, { x: 5, y: -6, z: 7, w: 0.5 }), 16);
  });
});
