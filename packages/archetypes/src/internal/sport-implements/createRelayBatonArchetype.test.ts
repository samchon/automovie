import { archetypeBandSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { createRelayBatonArchetype } from "./createRelayBatonArchetype";

/** World Athletics Technical Rule 24.5: the baton's length and outside diameter, metres, and least mass, kilograms. */
const LENGTH: readonly [number, number] = [0.28, 0.3];
const DIAMETER: readonly [number, number] = [0.038, 0.042];
const MASS: number = 0.05;

describe("createRelayBatonArchetype", (): void => {
  test("draws length and outside diameter across the rule's bands", (): void => {
    assert.deepEqual(
      archetypeBandSweep([
        {
          name: "relay baton length",
          minimum: LENGTH[0],
          maximum: LENGTH[1],
          source: "World Athletics Technical Rule 24.5",
          measure: (s: number): number => archetypeExtent(createRelayBatonArchetype({}, s), "y").size,
        },
        {
          name: "relay baton diameter",
          minimum: DIAMETER[0],
          maximum: DIAMETER[1],
          source: "World Athletics Technical Rule 24.5",
          measure: (s: number): number => archetypeExtent(createRelayBatonArchetype({}, s), "x").size,
        },
      ]),
      [],
    );
  });

  test("weighs at least the rule's 50 g and refuses less", (): void => {
    for (let seed: number = 0; seed < 50; ++seed) assert(createRelayBatonArchetype({}, seed).body.mass >= MASS);
    assert.throws((): unknown => createRelayBatonArchetype({ mass: 0.049 }, 1), AutoMovieArchetypeRefusal);
  });

  test("grips the whole tube at its middle across its diameter", (): void => {
    const baton = createRelayBatonArchetype({}, 4);
    const y = archetypeExtent(baton, "y");
    const grip = baton.affordance("grip");
    assert.deepEqual(grip.frame.translation, { x: 0, y: y.size / 2, z: 0 });
    assert.equal(grip.length, y.size);
    assert(grip.aperture !== undefined && Math.abs(grip.aperture - archetypeExtent(baton, "x").size) <= 1e-12);
    assert.equal(grip.grip, "power");
  });

  test("puts the front and back faces on the tube's two ends", (): void => {
    const baton = createRelayBatonArchetype({}, 4);
    const y = archetypeExtent(baton, "y");
    assert.equal(baton.affordance("back").frame.translation.y, y.low);
    assert.equal(baton.affordance("front").frame.translation.y, y.high);
  });
});
