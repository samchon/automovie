import assert from "node:assert/strict";
import { test } from "vitest";

import { peakShare } from "./peakShare";

test("the time of a swing bends about its peak, keeps its ends and order and turns back", () => {
  for (const peak of [0.2, 0.5, 0.75]) {
    assert.equal(peakShare(0, peak), 0);
    assert.ok(Math.abs(peakShare(1, peak) - 1) < 1e-12);
    assert.ok(Math.abs(peakShare(peak, peak) - 0.5) < 1e-12);
    let last: number = -1;
    for (let k: number = 0; k <= 16; ++k) {
      const bent: number = peakShare(k / 16, peak);
      assert.ok(bent > last);
      assert.ok(Math.abs(peakShare(bent, 1 - peak) - k / 16) < 1e-12);
      last = bent;
    }
  }
  assert.equal(peakShare(0.3, 0.5), 0.3);
});
