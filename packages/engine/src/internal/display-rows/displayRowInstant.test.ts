import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { displayRowInstant } from "./displayRowInstant";

describe("displayRowInstant", () => {
  test("reads a frame's sub-sample second on the placed clock", () => {
    const clock = { rate: 24, start: 2, offsets: Float64Array.of(0, 0.25) };
    assert.equal(displayRowInstant(clock, 0, 0), 2);
    assert.equal(displayRowInstant(clock, 12, 0), 12 / 24 + 2);
    assert.equal(displayRowInstant(clock, 12, 1), (12 + 0.25) / 24 + 2);
  });
});
