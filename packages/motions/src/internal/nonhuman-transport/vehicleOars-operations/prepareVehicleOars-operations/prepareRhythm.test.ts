import { assert, describe, test } from "../../../../../../../test/src/support/unit";

import { prepareRhythm } from "./prepareRhythm";

describe("prepareRhythm", () => {
  // A drive share of 0.6 at 20 strokes/min, rising 0.01 per stroke/min, measured over 18-36.
  const rhythm = prepareRhythm({ slope: 0.01, intercept: 0.4, minimum: 18, maximum: 36 });

  test("reads the linear fit inside the measured range", () => {
    assert.ok(Math.abs(rhythm(20) - 0.6) <= 1e-15);
    assert.ok(Math.abs(rhythm(30) - 0.7) <= 1e-15);
  });

  test("holds the rate at the range's ends outside it", () => {
    assert.equal(rhythm(10), rhythm(18));
    assert.equal(rhythm(50), rhythm(36));
  });
});
