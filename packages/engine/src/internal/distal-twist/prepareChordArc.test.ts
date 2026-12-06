import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareChordArc } from "./prepareChordArc";

describe("prepareChordArc", () => {
  test("reads a direction inside the arc's sector at its full length", () => {
    const arc = prepareChordArc({ min: -30, max: 60 }, 1)!;
    // 2 * (cos 15, sin 15) lies between -30 and 60 degrees.
    const t = (15 * Math.PI) / 180;
    assert.ok(nclose(arc(2 * Math.cos(t), 2 * Math.sin(t)), 2, 1e-15));
  });

  test("reads a direction outside the sector at its better endpoint", () => {
    const arc = prepareChordArc({ min: 0, max: 90 }, 1)!;
    // (-1, -1) is 135 degrees from either end: dot = -1 at each.
    assert.ok(nclose(arc(-1, -1), -1, 1e-15));
    // (1, -1): 45 degrees past the low end, dot 1 with (1, 0).
    assert.ok(nclose(arc(1, -1), 1, 1e-15));
  });

  test("mirrors the arc by the sign", () => {
    const arc = prepareChordArc({ min: 0, max: 90 }, -1)!;
    assert.ok(nclose(arc(0.6, -0.8), 1, 1e-15));
  });

  test("declines an arc of a half turn or more, or past a full turn", () => {
    assert.equal(prepareChordArc({ min: 0, max: 180 }, 1), undefined);
    assert.equal(prepareChordArc({ min: 350, max: 370 }, 1), undefined);
  });
});
