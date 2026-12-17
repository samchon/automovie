import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createBoatArchetype } from "./createBoatArchetype";
import { vehicleBoatArchetype } from "./vehicleBoatArchetype";

test("lifts a rowboat's oars exactly as far as their hinges travel, and gives a canoe none", () => {
  const rowboat = requireArchetypeFixture(createBoatArchetype({ kind: "rowboat" }, 1));
  const { oars } = vehicleBoatArchetype(rowboat);
  assert.ok(oars !== undefined);
  assert.equal(oars.clear, rowboat.affordance("leftOar").travel);
  const canoe = requireArchetypeFixture(createBoatArchetype({ kind: "canoe" }, 1));
  assert.equal(vehicleBoatArchetype(canoe).oars, undefined);
});
