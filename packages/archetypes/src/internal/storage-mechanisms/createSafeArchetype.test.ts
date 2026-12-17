import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createSafeArchetype } from "./createSafeArchetype";

// The AMSEC BFX6030's published figures: 26 in deep, a 22 5/16 in clear opening.
const INCH: number = 0.0254;

test("fills the opening between the stiles with the door and hangs it on the requested side", (): void => {
  for (const [hinge, sign] of [
    ["right", 1],
    ["left", -1],
  ] satisfies ["left" | "right", number][]) {
    const safe = requireArchetypeFixture(createSafeArchetype({ hinge }));
    const door = archetypeExtent(safe, "x", ["door"]);
    assert.ok(Math.abs(door.high - archetypeExtent(safe, "x", ["stile-left"]).low) <= 1e-9, hinge);
    assert.ok(Math.abs(door.low - archetypeExtent(safe, "x", ["stile-right"]).high) <= 1e-9, hinge);
    const at = safe.affordance("door").frame.translation;
    assert.ok(Math.abs(at.x - (sign * (22 + 5 / 16) * INCH) / 2) <= 1e-9, hinge);
    assert.ok(Math.abs(at.z - 26 * INCH) <= 1e-9, hinge);
  }
});

test("weighs the safe at its published 1081 lb", (): void => {
  assert.ok(Math.abs(requireArchetypeFixture(createSafeArchetype()).body.mass - 1081 * 0.45359237) <= 1e-9);
});
