import assert from "node:assert/strict";
import { test } from "vitest";

import { mapHumanShoulder } from "./mapHumanShoulder";

test("the blade stays on its measured station and bearing as the armhole turns into the collar", () => {
  for (const degrees of [308, 314]) for (const rail of [31, 35, 41, 43]) {
    const target = (degrees - 270) * 64 / 360;
    const at = (row: number, side: number) => mapHumanShoulder(row, side, 34, 55, target, rail);
    const blade = at(rail, Math.round(target));
    assert.equal(blade.material, rail);
    assert.ok(Math.abs(blade.lateral - target) < 1e-12);
    for (let row = 26; row <= 49; ++row) {
      for (let column = 0; column <= 31; ++column) {
        const a = at(row, column);
        const b = at(row, column + 1);
        const c = at(row + 1, column);
        assert.ok(c.material > a.material);
        assert.ok(b.lateral > a.lateral);
        if (row >= 34 && row < 42 && column >= 9 && column < 21) continue;
        const d = at(row + 1, column + 1);
        const area = (p: typeof a, q: typeof a, r: typeof a): number =>
          (q.lateral - p.lateral) * (r.material - p.material) - (q.material - p.material) * (r.lateral - p.lateral);
        assert.ok(area(a, b, c) > 0 && area(d, c, b) > 0 && area(a, b, d) > 0 && area(a, d, c) > 0,
          `armhole cell ${row},${column} at ${degrees} degrees`);
      }
    }
    // The old single-corner displacement skipped more than two rows.
    for (const side of [9, 21]) {
      assert.ok(at(34, side).material - at(33, side).material < 2);
      assert.ok(at(43, side).material - at(42, side).material < 2);
    }
  }
});
