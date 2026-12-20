import assert from "node:assert/strict";
import { test } from "vitest";

import { householdPlacementCases } from "./householdPlacementCases";

test("a missing placement leaves the next selected work surface discoverable", () => {
  const rows = [...householdPlacementCases(["m-average", "f-average"],
    (name) => name === "household-laundry-m-average" || name === "household-brick-f-average")];
  assert.deepEqual(rows.map(({ name }) => name), ["household-laundry-m-average", "household-brick-f-average"]);
  for (const row of rows) {
    assert.equal(row.verdicts?.[0]?.passed, false);
    assert.match(row.verdicts![0]!.detail, /pickup lift, setback and retreat/);
  }
});
