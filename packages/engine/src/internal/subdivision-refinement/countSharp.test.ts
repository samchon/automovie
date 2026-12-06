import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { countSharp } from "./countSharp";

describe("countSharp", () => {
  test("counts the edges with positive sharpness", () => {
    assert.equal(countSharp([0, 0.5, 10, 0, 2]), 3);
    assert.equal(countSharp([]), 0);
  });
});
