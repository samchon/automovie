import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { blendUv } from "./blendUv";

describe("blendUv", () => {
  test("returns the authored ends exactly and interpolates between them", () => {
    const axis = { atZero: 2, atOne: 6 };
    assert.equal(blendUv(axis, 0, 4), 2);
    assert.equal(blendUv(axis, 4, 4), 6);
    // A quarter of the way from 2 to 6.
    assert.equal(blendUv(axis, 1, 4), 3);
  });

  test("divides first when the numerator times the span overflows", () => {
    // MAX * 3 overflows, while MAX * 0.75 is the correctly rounded answer.
    assert.equal(
      blendUv({ atZero: 0, atOne: Number.MAX_VALUE }, 3, 4),
      Number.MAX_VALUE * 0.75,
    );
  });

  test("weights the ends separately when the span itself overflows", () => {
    // Halfway between -MAX and MAX is 0, though MAX - (-MAX) overflows.
    assert.equal(
      blendUv({ atZero: -Number.MAX_VALUE, atOne: Number.MAX_VALUE }, 1, 2),
      0,
    );
  });
});
