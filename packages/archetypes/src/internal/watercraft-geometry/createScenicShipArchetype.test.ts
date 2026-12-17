import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createScenicShipArchetype } from "./createScenicShipArchetype";

test("seats rowers only in the oared ship, four benches a side", (): void => {
  const rowers = (kind: "oared" | "wheelhouse"): number =>
    requireArchetypeFixture(createScenicShipArchetype({ kind }, 1)).affordances.filter(
      (site) => site.id.startsWith("rower-"),
    ).length;
  assert.equal(rowers("oared"), 8);
  assert.equal(rowers("wheelhouse"), 0);
});
