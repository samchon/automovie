import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createWeaponLoopArchetype } from "./createWeaponLoopArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("leaves the read 1.5 in opening clear between a belt loop's walls", (): void => {
  const model = requireArchetypeFixture(createWeaponLoopArchetype({ kind: "belt", model: "rothco" }, 3));
  const aperture: number = 1.5 * 0.0254;
  assert.ok(nclose(archetypeExtent(model, "x", ["wallLeft"]).low - archetypeExtent(model, "x", ["wallRight"]).high, aperture));
  assert.ok(nclose(archetypeExtent(model, "z", ["wallFront"]).low - archetypeExtent(model, "z", ["wallBack"]).high, aperture));
});

test("hangs a belt loop below its strap and keeps a back sleeve's strap within it", (): void => {
  const belt = requireArchetypeFixture(createWeaponLoopArchetype({ kind: "belt" }, 3));
  assert.ok(nclose(archetypeExtent(belt, "y", ["strap"]).low, belt.affordance("socket").frame.translation.y));
  const back = requireArchetypeFixture(createWeaponLoopArchetype({ kind: "back" }, 5));
  assert.ok(nclose(archetypeExtent(back, "y").high, back.affordance("socket").frame.translation.y));
});
