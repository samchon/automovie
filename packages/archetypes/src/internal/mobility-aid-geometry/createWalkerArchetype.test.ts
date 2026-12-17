import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createWalkerArchetype } from "./createWalkerArchetype";

describe("createWalkerArchetype", (): void => {
  test("sets the walker's grips on its side rails, the frame's width less one tube apart", (): void => {
    for (const seed of [0, 1, 2]) {
      const walker = requireArchetypeFixture(createWalkerArchetype({}, seed));
      const left = walker.affordance("leftGrip");
      const apart: number = left.frame.translation.x - walker.affordance("rightGrip").frame.translation.x;
      assert.ok(Math.abs(apart - (archetypeExtent(walker, "x").size - left.aperture!)) <= 1e-9, `${seed}: ${apart}`);
    }
  });
});
