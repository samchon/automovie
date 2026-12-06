import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { createSnowboardArchetype } from "./createSnowboardArchetype";

/** The Burton Custom Camber 154's read figures, metres. */
const LENGTH: number = 1.54;
const WAIST: number = 0.25;
const STANCE: number = 0.53;

const DECK: string[] = ["deck-1", "deck-2", "deck-3", "deck-4"];

describe("createSnowboardArchetype", (): void => {
  test("measures the read board's length tip to tail along Z, centred on the waist", (): void => {
    const z = archetypeExtent(createSnowboardArchetype({}, 1), "z", DECK);
    assert(Math.abs(z.low + LENGTH / 2) <= 1e-12);
    assert(Math.abs(z.high - LENGTH / 2) <= 1e-12);
  });

  test("rests the base on the floor and raises both ends off it", (): void => {
    const board = createSnowboardArchetype({}, 1);
    assert(Math.abs(archetypeExtent(board, "y", DECK).low) <= 1e-12);
    for (const tip of ["deck-1", "deck-4"])
      assert(archetypeExtent(board, "y", [tip]).high > archetypeExtent(board, "y", ["deck-2"]).high);
  });

  test("places the edge sockets on the floor at the waist's half width", (): void => {
    const board = createSnowboardArchetype({}, 1);
    assert.deepEqual(board.affordance("leftEdge").frame.translation, { x: WAIST / 2, y: 0, z: 0 });
    assert.deepEqual(board.affordance("rightEdge").frame.translation, { x: -WAIST / 2, y: 0, z: 0 });
  });

  test("spaces the bindings by the read stance, front toward -Z, on top of their pads", (): void => {
    const board = createSnowboardArchetype({}, 1);
    const front = board.affordance("frontBinding").frame.translation;
    const rear = board.affordance("rearBinding").frame.translation;
    assert(Math.abs(rear.z - front.z - STANCE) <= 1e-12);
    assert(Math.abs(front.z + rear.z) <= 1e-12);
    for (const [site, pad] of [
      [front, "frontBinding"],
      [rear, "rearBinding"],
    ] satisfies [typeof front, "frontBinding" | "rearBinding"][])
      assert(Math.abs(site.y - archetypeExtent(board, "y", [pad]).high) <= 1e-12);
  });

  test("draws the mass inside its band and takes an authored mass exactly", (): void => {
    for (let seed: number = 0; seed < 50; ++seed) {
      const mass: number = createSnowboardArchetype({}, seed).body.mass;
      assert(mass >= 2.8 && mass <= 3.8);
    }
    for (const mass of [2.8, 3.3, 3.8])
      assert.equal(createSnowboardArchetype({ mass }, 7).body.mass, mass);
  });

  test("refuses a mass outside the band", (): void => {
    for (const mass of [2.7, 3.9])
      assert.throws(
        (): unknown => createSnowboardArchetype({ mass }, 1),
        AutoMovieArchetypeRefusal,
      );
  });

  test("serializes identically for identical parameters and seed", (): void => {
    assert.equal(
      JSON.stringify(createSnowboardArchetype({}, 3).shapes()),
      JSON.stringify(createSnowboardArchetype({}, 3).shapes()),
    );
  });
});
