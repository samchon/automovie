import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { overlappingArcs } from "./overlappingArcs";

describe("overlappingArcs", () => {
  test("keeps a tangent wrist solution through translation and a whole turn", () => {
    const held: number = 37.789055294532176;
    const translated: number = 37.78905529453216;
    for (const turn of [0, -360, 360]) {
      const at: number = translated + turn;
      assert.equal(overlappingArcs({ from: held, to: held }, { from: at, to: at }), true);
      const other: number = at + 1e-10;
      assert.equal(overlappingArcs({ from: held, to: held }, { from: other, to: other }), false);
    }
  });

  test("reads plain overlap, touching ends and a gap", () => {
    assert.equal(overlappingArcs({ from: 10, to: 20 }, { from: 15, to: 30 }), true);
    assert.equal(overlappingArcs({ from: 0, to: 10 }, { from: 10, to: 20 }), true);
    assert.equal(overlappingArcs({ from: 10, to: 20 }, { from: 21, to: 30 }), false);
  });

  test("takes the second arc in the turn nearest the first", () => {
    // 355..365 shifted by -360 is -5..5, inside -10..10.
    assert.equal(overlappingArcs({ from: -10, to: 10 }, { from: 355, to: 365 }), true);
    // 370..380 shifted by -360 is 10..20, clear of 0..5.
    assert.equal(overlappingArcs({ from: 0, to: 5 }, { from: 370, to: 380 }), false);
    assert.equal(overlappingArcs({ from: 715, to: 725 }, { from: -5, to: 5 }), true);
  });
});
