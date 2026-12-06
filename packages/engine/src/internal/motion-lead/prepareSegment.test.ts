import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSegment } from "./prepareSegment";

describe("prepareSegment", () => {
  const at = prepareSegment([0, 1, 3, 6]);
  test("finds the interval holding a value, the later one at a shared knot", () => {
    assert.equal(at(0.5), 0);
    assert.equal(at(1), 1);
    assert.equal(at(4), 2);
  });
  test("clamps to the first and last interval", () => {
    assert.equal(at(-2), 0);
    assert.equal(at(6), 2);
    assert.equal(at(99), 2);
  });
});
