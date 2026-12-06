import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";
import { createStorageArchetype } from "./createStorageArchetype";

test("builds a saved bookcase recipe as the IKEA BILLY it models, under its id and seed", (): void => {
  // IKEA BILLY: 80 x 28 x 202 cm.
  const saved = createStorageArchetype({ kind: "bookcase", id: "shelves" }, 31);
  assert.equal(saved.id, "shelves");
  assert.equal(saved.dimensions.width, 0.8);
  assert.equal(saved.dimensions.depth, 0.28);
  assert.equal(saved.dimensions.height, 2.02);
  // The seed reaches the free mass draw: two seeds draw two masses.
  assert.notEqual(
    createStorageArchetype({ kind: "bookcase" }, 31).dimensions.mass,
    createStorageArchetype({ kind: "bookcase" }, 32).dimensions.mass,
  );
});

test("hands each kind to the producer that has its affordances", (): void => {
  for (const [kind, affordance] of [
    ["bookcase", "shelf1"],
    ["wardrobe", "leftDoor"],
    ["locker", "door"],
    ["chest", "drawer1"],
    ["filingCabinet", "drawer1"],
  ] satisfies [AutoMovieArchetypeStorage.Kind, AutoMovieArchetypeStorage.Affordance][])
    assert.equal(createStorageArchetype({ kind }, 7).affordance(affordance).id, affordance, kind);
});
