import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { cycleMetachronal } from "./cycleMetachronal";

describe("cycleMetachronal", () => {
  test("lands each pair (count - 1 - index) lags after the hind pair, the right side by opposition", () => {
    const table = cycleMetachronal({
      pairs: [{ left: "LF", right: "RF" }, { left: "LM", right: "RM" }, { left: "LH", right: "RH" }],
      duty: 0.6,
      lag: 0.4,
    });
    assert.ok(table.success);
    if (!table.success) return;
    const touch = Object.fromEntries(table.value.map((f) => [f.effector, f.touchdown]));
    assert.ok(Math.abs(touch.LF! - 0.8) < 1e-15);
    assert.ok(Math.abs(touch.RF! - 0.3) < 1e-15);
    assert.ok(Math.abs(touch.LM! - 0.4) < 1e-15);
    assert.ok(Math.abs(touch.RM! - 0.9) < 1e-15);
    assert.equal(touch.LH, 0);
    assert.equal(touch.RH, 0.5);
    assert.ok(table.value.every((f) => f.duty === 0.6));
  });
  test("keeps a one-sided pair", () => {
    const table = cycleMetachronal({ pairs: [{ right: "R" }], duty: 0.5, lag: 0, opposition: 0.25 });
    assert.deepEqual(table, { success: true, value: [{ effector: "R", touchdown: 0.25, duty: 0.5 }] });
  });
  test("refuses in order: no pair, an empty pair, a repeated effector, duty, lag, opposition", () => {
    const kinds = [
      cycleMetachronal({ pairs: [], duty: 0.5, lag: 0.1 }),
      cycleMetachronal({ pairs: [{}], duty: 0.5, lag: 0.1 }),
      cycleMetachronal({ pairs: [{ left: "A" }, { right: "A" }], duty: 2, lag: 0.1 }),
      cycleMetachronal({ pairs: [{ left: "A" }], duty: 1, lag: 0.1 }),
      cycleMetachronal({ pairs: [{ left: "A" }], duty: 0.5, lag: 1 }),
      cycleMetachronal({ pairs: [{ left: "A" }], duty: 0.5, lag: 0.1, opposition: -0.1 }),
    ].map((r) => (r.success ? "ok" : `${r.type}:${r.axis}`));
    assert.deepEqual(kinds, ["pairs:pairs", "pairs:pairs[0]", "pairs:pairs[1].right", "duty:duty", "lag:lag", "lag:opposition"]);
  });
  test("names a repeated effector at its second slot within a pair and across pairs, at most once", () => {
    const within = cycleMetachronal({ pairs: [{ left: "L1", right: "L1" }], duty: 0.5, lag: 0.5 });
    assert.ok(!within.success);
    assert.deepEqual([within.type, within.axis], ["pairs", "pairs[0].right"]);
    const across = cycleMetachronal({ pairs: [{ left: "L1", right: "R1" }, { left: "L2", right: "R2" }, { right: "L1" }], duty: 0.5, lag: 0.5 });
    assert.ok(!across.success);
    assert.deepEqual([across.type, across.axis, across.value, across.feasible], ["pairs", "pairs[2].right", 2, { type: "range", minimum: null, maximum: 1, unit: "occurrences" }]);
  });
});
