import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { velocityXpbdSupportComplementarity } from "./velocityXpbdSupportComplementarity";

describe("velocityXpbdSupportComplementarity", () => {
  test("adds the row's response to every impulse to its free velocity", () => {
    const k = [
      [2, 1],
      [1, 3],
    ];
    assert.equal(velocityXpbdSupportComplementarity(k, [-1, 0.5], [0.5, 2], 0), 2);
    assert.equal(velocityXpbdSupportComplementarity(k, [-1, 0.5], [0.5, 2], 1), 7);
  });

  test("reads the free velocity with no impulse", () => {
    assert.equal(velocityXpbdSupportComplementarity([[1]], [-0.25], [], 0), -0.25);
  });
});
