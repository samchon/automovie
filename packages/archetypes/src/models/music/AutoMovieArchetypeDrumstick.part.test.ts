import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDrumstick } from "./AutoMovieArchetypeDrumstick";

// The bead of 9 mm radius is wider than the shaft of 0.565 in.
test("stands the drumstick on its butt", () =>
  assertObjectPart(AutoMovieArchetypeDrumstick.part(), { kg: 0.05, size: [0.018, 0.4064, 0.018], tolerance: 2e-4 }));

test("weighs a drumstick of stated sizes by its wood", () =>
  readObjects({ same: AutoMovieArchetypeDrumstick.part({ length: 0.4064 }), long: AutoMovieArchetypeDrumstick.part({ length: 0.43 }) }, ({ weigh }) => {
    // The stated length is the reference one, so the wood has to give the reference mass.
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.05) <= 5e-4, `${mass} kg`);
    assert.ok(weigh("long").mass > mass, "a longer stick weighs more");
  }));

test("puts the hand and the striking face of the drumstick on its axis and its bead", () =>
  readObjects({ stick: AutoMovieArchetypeDrumstick.part({ grip: 0.12 }) }, ({ site }) => {
    const grip = site("stick", "grip");
    assertTriple(grip.at, [0, 0.12, 0], "hand");
    assertTriple(grip.along, [0, 1, 0], "it closes round the shaft");
    assertTriple(grip.out, [0, 0, -1], "the palm is behind");
    const face = site("stick", "face");
    assertTriple(face.at, [0, 0.3974, 0.009], "face on the bead");
    assertTriple(face.out, [0, 0, 1], "it strikes forward");
    assertTriple(face.along, [0, 1, 0], "along the stick");
  }));

test("a broad shaft leaves the striking face on the custom bead", () =>
  readObjects({
    stick: AutoMovieArchetypeDrumstick.part({
      length: 0.42, diameter: 0.016, grip: 0.105, bead: 0.01,
      shaftFraction: 0.75, neckRatio: 0.55, kg: 0.065,
    }),
  }, ({ site, weigh }) => {
    assertTriple(site("stick", "face").at, [0, 0.41, 0.01], "bead");
    assertTriple(site("stick", "grip").at, [0, 0.105, 0], "shaft");
    assert.ok(Math.abs(weigh("stick").mass - 0.065) <= 1e-9);
  }));
