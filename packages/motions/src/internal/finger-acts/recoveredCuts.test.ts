import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { recoveredCuts } from "./recoveredCuts";

describe("recoveredCuts", () => {
  test("opens deliberate stand and walk cuts from the named recovery instant to action end", () => {
    const cuts = recoveredCuts("released");
    assert.deepEqual(Object.keys(cuts).sort(), ["stand", "walk"]);
    for (const target of ["stand", "walk"] as const) {
      const rows = cuts[target];
      assert.ok(rows !== undefined && rows.length === 1);
      assert.deepEqual(rows[0]!.window, { start: "released", end: 1 });
      assert.equal(rows[0]!.blend, 0.3);
    }
  });
});
