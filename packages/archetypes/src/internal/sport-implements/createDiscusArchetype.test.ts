import { archetypeBandSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { createDiscusArchetype } from "./createDiscusArchetype";

/** World Athletics Technical Rule 34.2: each discus's diameter and centre thickness, metres, and admission mass, kilograms. */
const RULE = {
  men: { diameter: [0.219, 0.221], thickness: [0.044, 0.046], mass: 2 },
  women: { diameter: [0.18, 0.182], thickness: [0.037, 0.039], mass: 1 },
} satisfies Record<string, Record<string, number | [number, number]>>;

describe("createDiscusArchetype", (): void => {
  test("draws each discus's diameter and centre thickness across the rule's bands", (): void => {
    assert.deepEqual(
      archetypeBandSweep(
        (["men", "women"] satisfies ("men" | "women")[]).flatMap((kind) => [
          {
            name: `${kind}'s discus diameter`,
            minimum: RULE[kind].diameter[0],
            maximum: RULE[kind].diameter[1],
            source: "World Athletics Technical Rule 34.2",
            measure: (s: number): number => archetypeExtent(createDiscusArchetype({ kind }, s), "x").size,
          },
          {
            name: `${kind}'s discus thickness`,
            minimum: RULE[kind].thickness[0],
            maximum: RULE[kind].thickness[1],
            source: "World Athletics Technical Rule 34.2",
            measure: (s: number): number => archetypeExtent(createDiscusArchetype({ kind }, s), "y").size,
          },
        ]),
      ),
      [],
    );
  });

  test("weighs each discus at the rule's admission mass and refuses another", (): void => {
    for (const kind of ["men", "women"] satisfies ("men" | "women")[]) assert.equal(createDiscusArchetype({ kind }, 3).body.mass, RULE[kind].mass);
    assert.throws((): unknown => createDiscusArchetype({ kind: "men", mass: 1 }, 1), AutoMovieArchetypeRefusal);
  });

  test("lays the discus flat on the floor and hooks the grip through its middle", (): void => {
    const discus = createDiscusArchetype({ kind: "men" }, 4);
    const y = archetypeExtent(discus, "y");
    assert(Math.abs(y.low) <= 1e-12);
    const grip = discus.affordance("grip");
    assert.deepEqual(grip.frame.translation, { x: 0, y: y.size / 2, z: 0 });
    assert(grip.aperture !== undefined && Math.abs(grip.aperture - y.size) <= 1e-12);
    assert.equal(grip.grip, "hook");
  });

  test("puts the rim ledge on the disc's top edge toward +Z", (): void => {
    const discus = createDiscusArchetype({ kind: "women" }, 4);
    const rim = discus.affordance("rim").frame.translation;
    assert(Math.abs(rim.y - archetypeExtent(discus, "y").high) <= 1e-12);
    assert(Math.abs(rim.z - archetypeExtent(discus, "z").high) <= 1e-12);
    assert.equal(rim.x, 0);
  });
});
