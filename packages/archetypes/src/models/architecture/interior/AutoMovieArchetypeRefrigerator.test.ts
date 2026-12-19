import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeRefrigerator } from "./AutoMovieArchetypeRefrigerator";

// A millimetre, the tolerance for a part following its articulation.
const MM: number = 1e-3;

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= MM, `${label}: ${got}, ${wanted} expected`);
}

test("swings the fridge door on its +X hinge with its handle, the freezer door staying shut", (): void => {
  const fridge = requireArchetypeFixture(AutoMovieArchetypeRefrigerator.create({}, 6));
  const half: number = archetypeExtent(fridge, "x").high;
  const face: number = fridge.affordance("fridgeDoor").frame.translation.z;
  const opened = requireArchetypeFixture(fridge.articulate({ fridgeDoor: 90 }));
  near(archetypeExtent(opened, "x", ["fridgeDoor-leaf"]).high, half, "the hinge edge stays on the +X side");
  const leaf: number = archetypeExtent(opened, "z", ["fridgeDoor-leaf"]).high - face;
  assert.ok(
    opened.affordance("fridgeHandle").frame.translation.z - face > leaf / 2,
    "the handle swings out with the door's far edge",
  );
  near(archetypeExtent(opened, "z", ["freezerDoor-leaf"]).high, face, "the freezer door stays shut");
});
