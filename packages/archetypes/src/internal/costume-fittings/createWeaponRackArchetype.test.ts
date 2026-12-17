import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createWeaponRackArchetype } from "./createWeaponRackArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("builds the Gladney stand whole to its read width, depth and height", (): void => {
  const model = requireArchetypeFixture(createWeaponRackArchetype({ model: "gladney" }, 2));
  assert.ok(nclose(archetypeExtent(model, "x").size, 0.695));
  assert.ok(nclose(archetypeExtent(model, "z").size, 0.22));
  assert.ok(nclose(archetypeExtent(model, "y").low, 0));
  assert.ok(nclose(archetypeExtent(model, "y").high, 0.66));
});

test("fits its outer slots against the posts, each slot under its rail notch", (): void => {
  const model = requireArchetypeFixture(createWeaponRackArchetype({ model: "medievalExtreme" }, 4));
  const first = model.affordance("slot1");
  const last = model.affordance("slot6");
  assert.ok(nclose(first.frame.translation.x - first.width! / 2, archetypeExtent(model, "x", ["leftPost"]).high));
  assert.ok(nclose(last.frame.translation.x + last.width! / 2, archetypeExtent(model, "x", ["rightPost"]).low));
  for (const k of [1, 2, 3, 4, 5, 6] as const) assert.ok(nclose(model.affordance(`slot${k}`).frame.translation.x, model.affordance(`rail${k}`).frame.translation.x), `${k}`);
});
