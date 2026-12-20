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

test("cradling needs its own measured bundle even when selected alone", () => {
  const rows = [...householdPlacementCases(undefined, (name) => name === "household-infant")];
  assert.deepEqual(rows.map(({ name }) => name), ["household-infant"]);
  assert.equal(rows[0]!.verdicts?.[0]?.passed, false);
  assert.match(rows[0]!.verdicts![0]!.detail, /infant dimensions and masses, bench height and pickup lift/);
});
