import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { widest } from "./widest";

describe("widest", () => {
  test("reads the range's end farthest from zero", () => {
    assert.equal(widest({ min: -70, max: 30 }), 70);
    assert.equal(widest({ min: 10, max: 145 }), 145);
  });

  test("reads zero for no range", () => {
    assert.equal(widest(null), 0);
  });
});
