import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeLoad } from "../../furniture/AutoMovieArchetypeLoad";
import { createLoadArchetype } from "./createLoadArchetype";

describe("createLoadArchetype", (): void => {
  test("adds the contents to the body's mass and keeps the container's own figure", (): void => {
    const full = createLoadArchetype({ kind: "crate", mass: 2.5, load: 22.5 });
    assert.equal(full.dimensions.mass, 2.5);
    assert.equal(full.properties.mass, 25);
    assert.equal(createLoadArchetype({ kind: "crate", mass: 2.5 }).properties.mass, 2.5);
    // A filled sack's figure is its whole mass; it takes no further contents.
    assert.equal(createLoadArchetype({ kind: "sack", load: 0 }).properties.mass, 25);
  });

  test("refuses contents below zero or above the container's capacity, both ends admitted", (): void => {
    for (const [kind, load] of [
      ["crate", 0],
      ["crate", 22.5],
    ] satisfies [AutoMovieArchetypeLoad.Kind, number][])
      assert.doesNotThrow(() => createLoadArchetype({ kind, mass: 2.5, load }));
    for (const [kind, load, capacity] of [
      ["crate", -1, 22.5],
      ["crate", 22.6, 22.5],
      ["crate", Infinity, 22.5],
      ["sack", 0.1, 0],
    ] satisfies [AutoMovieArchetypeLoad.Kind, number, number][])
      assert.throws(() => createLoadArchetype({ kind, load }), {
        name: "AutoMovieArchetypeRefusal",
        kind: "parameter",
        archetype: "load",
        axis: "load",
        value: load,
        feasible: { kind: "range", minimum: 0, maximum: capacity, unit: "kg" },
      });
  });
});
