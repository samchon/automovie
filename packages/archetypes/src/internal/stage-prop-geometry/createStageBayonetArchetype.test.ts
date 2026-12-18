import assert from "node:assert/strict";
import { test } from "vitest";
import { createLongGunArchetype } from "../stage-mechanisms/createLongGunArchetype";
import { createStageBayonetArchetype } from "./createStageBayonetArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("slides its socket over the musket's barrel with half a millimetre to spare all round", (): void => {
  const barrel = requireArchetypeFixture(createLongGunArchetype({ kind: "musket" })).parts.find((part): boolean => part.id === "barrel");
  if (barrel?.geometry.type !== "primitive" || barrel.geometry.shape.type !== "cylinder") assert.fail("barrel");
  const bayonet = requireArchetypeFixture(createStageBayonetArchetype());
  const axis = bayonet.affordance("socket").frame.translation;
  for (const [side, along] of [["left", "x"], ["right", "x"], ["upper", "z"], ["lower", "z"]] satisfies [string, "x" | "z"][]) {
    const slab = bayonet.parts.find((part): boolean => part.id === `socket-${side}`);
    if (slab?.geometry.type !== "primitive" || slab.geometry.shape.type !== "box" || slab.transform === null) assert.fail(side);
    const thickness: number = along === "x" ? slab.geometry.shape.width : slab.geometry.shape.depth;
    const clear: number = Math.abs(slab.transform.translation[along] - axis[along]) - thickness / 2 - barrel.geometry.shape.radius;
    assert.ok(Math.abs(clear - 0.0005) <= 1e-12, side);
  }
});
