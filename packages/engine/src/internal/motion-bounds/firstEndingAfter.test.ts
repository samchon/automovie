import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { firstEndingAfter } from "./firstEndingAfter";

const spans = [
  { start: 0, end: 1 },
  { start: 1, end: 2.5 },
  { start: 2.5, end: 4 },
];

describe("firstEndingAfter", () => {
  test("gives a knot to the span that starts there", () => {
    assert.equal(firstEndingAfter(spans, 0), 0);
    assert.equal(firstEndingAfter(spans, 1), 1);
    assert.equal(firstEndingAfter(spans, 2.5), 2);
  });

  test("finds the span holding an inner time, and none past the last end", () => {
    assert.equal(firstEndingAfter(spans, 0.5), 0);
    assert.equal(firstEndingAfter(spans, 3), 2);
    assert.equal(firstEndingAfter(spans, 4), 3);
    assert.equal(firstEndingAfter([], 1), 0);
  });
});
