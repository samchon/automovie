import { archetypeBandSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { createShotArchetype } from "./createShotArchetype";

/** World Athletics Technical Rule 33.5: each shot's diameter band, metres, and its admission mass, kilograms. */
const RULE = {
  men: { diameter: [0.11, 0.13], mass: 7.26 },
  women: { diameter: [0.095, 0.11], mass: 4 },
} satisfies Record<string, { diameter: [number, number]; mass: number }>;

describe("createShotArchetype", (): void => {
  test("draws each shot's diameter across the rule's band, measured on the ball", (): void => {
    assert.deepEqual(
      archetypeBandSweep(
        (["men", "women"] satisfies ("men" | "women")[]).map((kind) => ({
          name: `${kind}'s shot diameter`,
          minimum: RULE[kind].diameter[0],
          maximum: RULE[kind].diameter[1],
          source: "World Athletics Technical Rule 33.5",
          measure: (s: number): number => archetypeExtent(createShotArchetype({ kind }, s), "x").size,
        })),
      ),
      [],
    );
  });

  test("weighs each shot at the rule's admission mass", (): void => {
    for (const kind of ["men", "women"] satisfies ("men" | "women")[])
      for (const seed of [0, 1, 2]) assert.equal(createShotArchetype({ kind }, seed).body.mass, RULE[kind].mass);
    assert.throws((): unknown => createShotArchetype({ kind: "women", mass: 7.26 }, 1), AutoMovieArchetypeRefusal);
  });

  test("rests the ball on the floor and grips it at its centre, the hand spanning it", (): void => {
    const shot = createShotArchetype({ kind: "men" }, 5);
    const y = archetypeExtent(shot, "y");
    assert(Math.abs(y.low) <= 1e-12);
    const grip = shot.affordance("grip");
    assert.deepEqual(grip.frame.translation, { x: 0, y: y.size / 2, z: 0 });
    assert.equal(grip.aperture, y.size);
    assert.equal(grip.grip, "power");
    assert.equal(grip.symmetry, "round");
  });

  test("names the shot for its competition and casts it in iron", (): void => {
    const shot = createShotArchetype({ kind: "women", id: "shot-2" }, 1);
    assert.equal(shot.name, "women's shot");
    assert.equal(shot.id, "shot-2");
    assert.equal(shot.physicalMaterial, "iron");
  });
});
