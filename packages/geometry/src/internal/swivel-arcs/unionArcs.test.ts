import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { unionArcs } from "./unionArcs";

describe("unionArcs", () => {
  test("merges touching and wrapped arcs and repeats them on adjacent turns", () => {
    assert.deepEqual(unionArcs([{ from: 350, to: 370 }, { from: 10, to: 20 }]), [
      { from: -350, to: -340 },
      { from: -10, to: 20 },
      { from: 350, to: 380 },
      { from: 710, to: 730 },
    ]);
  });

  test("recognizes a covered turn", () => {
    assert.equal(unionArcs([{ from: 0, to: 200 }, { from: 190, to: 370 }]), "all");
  });

  test("keeps the end of an arc that starts in the turn", () => {
    let moved: number = 0;
    for (let i: number = 1; i <= 1000; ++i) {
      // One binade apart and half a turn wide, the width rounds on a tie.
      const from: number = 64 + i / 29;
      const to: number = 200 + i / 19;
      if (from + (to - from) !== to) ++moved;
      const own = unionArcs([{ from, to }]);
      assert.ok(own !== "all");
      assert.deepEqual(own[1], { from, to });
    }
    assert.ok(moved > 0);
  });

  test("treats an arc wider than the spacing of representable degrees as the whole turn", () => {
    const lifted: number = 2 ** 62 - 3 * 512;
    assert.equal(unionArcs([{ from: lifted, to: lifted + 512 }]), "all");
  });
});
