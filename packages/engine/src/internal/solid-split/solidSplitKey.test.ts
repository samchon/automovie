import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidSplitKey } from "./solidSplitKey";

describe("solidSplitKey", () => {
  test("names a vector by its exact coordinates", () => {
    assert.equal(solidSplitKey({ x: 1, y: -0.5, z: 2 }), "1,-0.5,2");
  });
});
