import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { formationClipPosition } from "./formationClipPosition";

describe("formationClipPosition", () => {
  test("adds the way and the turn of its unit to the phase of the member", () => {
    assert.equal(formationClipPosition({ advance: 0.5, turn: 7 }, 0.125), 0.625);
    // A quarter cycle for each metre from the middle of the unit.
    assert.equal(formationClipPosition({ advance: 2.5, turn: 0.25 }, 0.125, 1), 0.875);
    assert.equal(formationClipPosition({ advance: 3.5, turn: 0.25 }, 0.25, 1), 0);
    assert.equal(formationClipPosition({ advance: -0.25, turn: 0 }, 0), 0.75);
  });

  test("starts the next cycle where a position rounds up to it", () => {
    // One less 1e-20 has no number of its own below one.
    assert.equal(formationClipPosition({ advance: -1e-20, turn: 0 }, 0), 0);
    assert.equal(formationClipPosition({ advance: -Number.MIN_VALUE, turn: 0 }, 0), 0);
    assert.equal(formationClipPosition({ advance: -Number.EPSILON / 2, turn: 0 }, 0), 1 - Number.EPSILON / 2);
  });
});
