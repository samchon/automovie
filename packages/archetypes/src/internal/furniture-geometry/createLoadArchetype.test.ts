import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createLoadArchetype } from "./createLoadArchetype";

test("adds the contents to the crate's own mass and weighs a sack at its full 25 kg", (): void => {
  const full = requireArchetypeFixture(createLoadArchetype({ kind: "crate", mass: 2.5, load: 22.5 }));
  assert.equal(full.dimensions.mass, 2.5);
  assert.equal(full.properties.mass, 25);
  assert.equal(requireArchetypeFixture(createLoadArchetype({ kind: "crate", mass: 2.5 })).properties.mass, 2.5);
  assert.equal(requireArchetypeFixture(createLoadArchetype({ kind: "sack", load: 0 })).properties.mass, 25);
});
