import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertPlantedOnGround } from "../../../internal/test/equipment-parts/assertPlantedOnGround";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeAxillaryCrutch as Crutch } from "./AutoMovieArchetypeAxillaryCrutch";

// The middle of 45 to 61 in is 1.3462 m, and the pad is wider and deeper than everything below it.
test("stands the underarm crutch on its foot at the middle length", () =>
  assertObjectPart(Crutch.part(), { kg: 1, size: [0.06, 1.3462, 0.18], tolerance: 2e-4 }));

test("draws the published lengths of the underarm crutch under its pad", () =>
  assertDrawnSizes((drawn) => Crutch.part(drawn), {
    length: { band: Crutch.BANDS.length, read: ({ site }) => site("pad")[1] },
  }));

test("keeps the handgrip of the underarm crutch at its own height", () =>
  readObjects(
    { short: Crutch.part({ length: 1.2 }), long: Crutch.part({ length: 1.5, gripHeight: 0.9 }) },
    ({ site }) => {
      for (const [id, height, length] of [["short", 0.81, 1.2], ["long", 0.9, 1.5]] as const) {
        const grip = site(id, "grip");
        assertTriple(grip.at, [0, height, 0], `${id}: between the rails`);
        assertTriple(grip.along, [0, 0, 1], `${id}: along the handgrip`);
        const pad = site(id, "pad");
        assertTriple(pad.at, [0, length, 0], `${id}: on top of the pad`);
        assertTriple(pad.out, [0, 1, 0], `${id}: it bears upward`);
      }
    },
  ));

test("weighs the underarm crutch by its matter and its tubes by their wall", () =>
  readObjects(
    { same: Crutch.part({ length: 1.3462 }), thin: Crutch.part({ tubeWall: 0.0015 }) },
    ({ weigh }) => {
      const { mass } = weigh("same");
      assert.ok(Math.abs(mass - 1) <= 0.03, `${mass} kg`);
      assert.ok(weigh("thin").mass < 0.75 * mass, "a thinner wall weighs less");
    },
  ));

test("bears on the ground only while the underarm crutch is planted", () =>
  assertPlantedOnGround(Crutch.part()));
