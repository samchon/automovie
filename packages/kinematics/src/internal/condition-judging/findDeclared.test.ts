import assert from "node:assert/strict";
import { test } from "vitest";

import { BESIDE_PASSES } from "../staging-reading/BESIDE_PASSES";
import { atMoment } from "../test/trial/atMoment";
import { findDeclared } from "./findDeclared";

test("cycle passes share authored names with or without the chosen group id", () => {
  for (const count of [32, 64]) {
    let reads = 0;
    const statements = Array.from({ length: count }, (_, index) => ({
      type: "instant" as const,
      get id() {
        ++reads;
        return "i" + index;
      },
    }));
    const other = { type: "instant" as const, id: "i1" };
    const find = findDeclared([{
      type: "cycle", id: "repeat", from: atMoment("start"), period: { least: 1 },
      until: { type: "passes", count },
      members: [{ phase: 0, statements: [{
        type: "choice", id: "which", at: atMoment("start"),
        groups: [{ id: "first", statements }, { id: "second", statements: [other] }],
      }] }],
    }]);
    assert.equal(reads, 0);
    for (let pass = 0; pass < count; ++pass) {
      const passes = [pass];
      assert.equal(find({ path: ["repeat", "which", "first", "i" + pass], passes }), statements[pass]);
      assert.equal(find({ path: ["repeat", "which", "i" + pass], passes }), statements[pass]);
      assert.equal(find({ path: ["repeat", "which", "second", "i1"], passes }), other);
      assert.equal(find({ path: ["repeat", "which", "absent"], passes }), null);
    }
    assert.equal(reads, count);
  }
});

test("a pass, the time before the first one and the time after the last one have declarations of their own", () => {
  const [step, before, after] = Array.from({ length: 3 }, () => ({ type: "instant" as const, id: "stands" }));
  const find = findDeclared([{
    type: "cycle", id: "walk", from: atMoment("start"), period: { least: 1 }, until: { type: "passes", count: 2 },
    members: [{ phase: 0, statements: [] }, { phase: 0.5, statements: [step!], before: [before!], after: [after!] }],
  }]);
  for (const [pass, one] of [[0, step], [1, step], [BESIDE_PASSES.before, before], [BESIDE_PASSES.after, after]] as const)
    assert.equal(find({ path: ["walk", "stands"], passes: [pass] }), one, String(pass));
});
