import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readRotatedY } from "./readRotatedY";

describe("readRotatedY", () => {
  test("returns only the Y coordinate", () => {
    assert.equal(readRotatedY(1, 2), 2);
  });
});
