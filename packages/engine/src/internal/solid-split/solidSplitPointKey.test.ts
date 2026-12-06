import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidSplitPointKey } from "./solidSplitPointKey";

describe("solidSplitPointKey", () => {
  test("names a position by its exact coordinates", () => {
    assert.equal(solidSplitPointKey(1, -0.5, 2), "1,-0.5,2");
    assert.notEqual(solidSplitPointKey(0.1 + 0.2, 0, 0), solidSplitPointKey(0.3, 0, 0));
  });
});
