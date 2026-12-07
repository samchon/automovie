import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { recoveryCuts } from "./recoveryCuts";

describe("recoveryCuts", () => {
  test("opens stand and walk cuts from the named beat through action end with deliberate blends", () => {
    const cuts = recoveryCuts("settled");
    assert.deepEqual(Object.keys(cuts).sort(), ["stand", "walk"]);
    for (const target of ["stand", "walk"] as const) {
      const rows = cuts[target];
      assert.ok(rows !== undefined && rows.length === 1);
      assert.deepEqual(rows[0]!.window, { start: "settled", end: 1 });
      assert.equal(rows[0]!.blend, 0.3);
    }
  });
});
