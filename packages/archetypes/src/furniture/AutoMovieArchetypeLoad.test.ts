import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeLoad as Load } from "../index";

describe("Crate and sack contents", (): void => {
  test("add the contents to the crate's mass while retaining its base figure", (): void => {
    const full = Load.create({ kind: "crate", mass: 2.5, load: 22.5 });
    assert.equal(full.dimensions.mass, 2.5);
    assert.equal(full.properties.mass, 25);
    assert.equal(Load.create({ kind: "crate", mass: 2.5 }).properties.mass, 2.5);
    assert.equal(Load.create({ kind: "sack", load: 0 }).properties.mass, 25);
  });

  test("report the capacity for an inadmissible contents mass", (): void => {
    for (const [kind, load, capacity] of [
      ["crate", -1, 22.5],
      ["crate", 22.6, 22.5],
      ["crate", Infinity, 22.5],
      ["sack", 0.1, 0],
    ] as const)
      assert.throws(
        () => Load.create({ kind, load }),
        {
          name: "AutoMovieArchetypeRefusal",
          kind: "parameter",
          archetype: "load",
          axis: "load",
          value: load,
          feasible: { kind: "range", minimum: 0, maximum: capacity, unit: "kg" },
        },
      );
  });
});
