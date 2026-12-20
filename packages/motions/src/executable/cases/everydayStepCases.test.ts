import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareMotionCaptureCases } from "./prepareMotionCaptureCases";

test("kerb discovery reports missing advance and phase lengths for every selected body", async () => {
  for (const family of ["everyday-step", "everyday-step-sweep"]) {
    const cases = await prepareMotionCaptureCases(family);
    assert.ok(cases);
    const rows = [...cases];
    if (family === "everyday-step") assert.deepEqual(rows.map(({ name }) => name), [family]);
    else assert.ok(rows.length > 1);
    for (const row of rows) {
      assert.equal(row.performers.length, 0);
      assert.equal(row.verdicts?.[0]?.passed, false);
      assert.match(row.verdicts![0]!.detail, /advance.*prepare, leadSwing, transfer, trailSwing and settle/);
    }
  }
});
