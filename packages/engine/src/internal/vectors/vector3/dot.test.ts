import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { dot } from "./dot";

describe("dot", () => {
  test("sums the component products", () => {
    assert.equal(dot({ x: 1, y: 2, z: 3 }, { x: 4, y: -5, z: 6 }), 12);
    assert.equal(dot({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), 0);
  });
});
