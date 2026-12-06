import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction, toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { cellFraction } from "./cellFraction";
import type { IHermiteCell } from "./IHermiteCell";

describe("cellFraction", () => {
  test("maps a time to its fraction of the cell from its epoch", () => {
    const cell = { epoch: toMotionKeyFraction(2), duration: toMotionKeyFraction(4) } as IHermiteCell;
    assert.equal(roundMotionKeyFraction(cellFraction(cell, toMotionKeyFraction(2))), 0);
    assert.equal(roundMotionKeyFraction(cellFraction(cell, toMotionKeyFraction(3))), 0.25);
    assert.equal(roundMotionKeyFraction(cellFraction(cell, toMotionKeyFraction(6))), 1);
  });
});
