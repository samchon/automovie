import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { harmonicWidth } from "./harmonicWidth";

describe("harmonicWidth", () => {
  test("counts the mean plus a cosine and sine per harmonic", () => {
    assert.equal(harmonicWidth(0), 1);
    assert.equal(harmonicWidth(3), 7);
  });
});
