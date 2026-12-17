import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createInfusionStandArchetype } from "./createInfusionStandArchetype";

describe("createInfusionStandArchetype", (): void => {
  test("stands the infusion stand on the floor, hook at its top and its mass below the outer tube's middle", (): void => {
    for (const seed of [0, 1, 2]) {
      const stand = requireArchetypeFixture(createInfusionStandArchetype({}, seed));
      const whole = archetypeExtent(stand, "y");
      const outer = archetypeExtent(stand, "y", ["outerTube"]);
      assert.ok(Math.abs(whole.low) <= 1e-9, `${seed}`);
      assert.ok(Math.abs(stand.affordance("hook").frame.translation.y - whole.high) <= 1e-9, `${seed}`);
      assert.ok(stand.body.centerOfMass !== null && stand.body.centerOfMass.y <= (outer.low + outer.high) / 2, `${seed}`);
    }
  });
});
