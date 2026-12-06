import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSpringboardArchetype } from "./createSpringboardArchetype";

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("createSpringboardArchetype", (): void => {
  test("builds the FIG springboard 1.20 m long, 0.60 m wide and 0.20 m high on the floor", (): void => {
    const board = createSpringboardArchetype({}, 1);
    near(archetypeExtent(board, "z").size, 1.2, "length");
    near(archetypeExtent(board, "x").size, 0.6, "width");
    near(archetypeExtent(board, "y").size, 0.2, "height");
    near(archetypeExtent(board, "y").low, 0, "on the floor");
  });

  test("takes off from its top across the whole board", (): void => {
    const surface = createSpringboardArchetype({}, 2).affordance("surface");
    assert.deepEqual(surface.frame.translation, { x: 0, y: 0.2, z: 0 });
    assert.equal(surface.width, 0.6);
    assert.equal(surface.depth, 1.2);
  });

  test("weighs the board within its 15 to 25 kg estimate", (): void => {
    for (let seed: number = 0; seed < 20; ++seed) {
      const mass: number = createSpringboardArchetype({}, seed).body.mass;
      assert(mass >= 15 && mass <= 25, `seed ${seed} mass ${mass}`);
    }
  });
});
