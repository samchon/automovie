import assert from "node:assert/strict";
import { test } from "vitest";

import { pianoKeyPart } from "../../internal/keyboard-mechanisms/pianoKeyPart";
import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeUprightPiano as Piano } from "./AutoMovieArchetypeUprightPiano";

/** An octave of 165 mm has seven white keys. */
const STEP: number = 0.165 / 7;

/** Front of the case, behind the keys. */
const CASE: number = 0.46;

test("moves both lids and all three pedals of an upright piano to their stops", () =>
  // The pedals reach 2.5 mm in front of the keyboard.
  assertObjectPart(Piano.part({ build: { keys: 4, pedals: 3 }, kg: 200 }), {
    kg: 200,
    size: [1.53, 1.21, 0.6125],
  }));

test("depresses a bass key and the damper pedal and leaves the next keys", () =>
  readObjects({ piano: Piano.part() }, ({ site, weigh }) => {
    assert.ok(Math.abs(weigh("piano").mass - 228) <= 1e-6);
    const played = { key1: 0.01, damperPedalHinge: Piano.REFERENCE.pedal.travel };
    // A0 is the first of 52 white keys and C8 the last. A finger meets them before the black ones.
    const a0 = [-25.5 * STEP, 0.7112, CASE + 0.1225] as const;
    assertTriple(site("piano", "key1").at, a0, "A0 at rest");
    assertTriple(site("piano", "key1", played).at, [a0[0], 0.7012, a0[2]], "A0 pressed");
    assertTriple(site("piano", "key88", played).at, [25.5 * STEP, 0.7112, a0[2]], "C8");
    assertTriple(site("piano", "key3", played).at, [-24.5 * STEP, 0.7112, a0[2]], "B0");
    // The black key between them stands 12.7 mm higher and is 95 mm long.
    assertTriple(
      site("piano", "key2", played).at,
      [-25 * STEP, 0.7239, CASE + 0.0475],
      "A sharp 0",
    );
    // The travel is that of 12 mm at the middle of the plate.
    const pedal = site("piano", "damperPedal", played);
    assert.ok(Math.abs(pedal.at[1] - 0.055) <= 1e-6, `${pedal.at[1]}`);
    assertTriple(site("piano", "softPedal", played).at, [-0.09, 0.067, CASE + 0.095], "soft pedal");
  }));

test("folds the fallboard over the keys and the lid open to the wall", () =>
  readObjects({ piano: Piano.part({ build: { keys: 4 } }) }, ({ site }) => {
    assertTriple(site("piano", "lidGrip").at, [0, 0.8889, CASE + 0.0075], "fallboard open");
    const shut = site("piano", "lidGrip", { lid: 90 });
    assertTriple(shut.at, [0, 0.7314, CASE + 0.15], "fallboard over the keys");
    assertTriple(shut.out, [0, 0, 1], "its free edge looks to the player");
    assertTriple(site("piano", "topLidGrip", { topLid: 90 }).at, [0, 1.67, 0.01], "lid open");
    assertTriple(site("piano", "topLidGrip", { lid: 90 }).at, [0, 1.2, CASE], "lid stays shut");
  }));

test("cuts a white key only on the side of its black neighbour", () => {
  const sizes = {
    step: 0.024,
    gap: 0.001,
    dip: 0.01,
    white: 0.02,
    keyLength: 0.15,
    blackLength: 0.099,
    blackWidth: 0.014,
    blackRise: 0.012,
  };
  const key = (left: boolean, right: boolean) => pianoKeyPart(sizes, { left, right });
  readObjects(
    {
      whole: key(false, false),
      left: key(true, false),
      right: key(false, true),
      both: key(true, true),
      black: pianoKeyPart(sizes, null),
    },
    ({ weigh }) => {
      // A front run of 23 by 50 mm, and a tail of 100 mm that loses 7.5 mm on each cut side.
      const front: number = 0.023 * 0.05;
      const kg = (area: number, height: number = 0.02): number =>
        MATTER_DENSITIES.plastic * area * height;
      for (const [id, area, height, moment] of [
        ["whole", 0.023 * 0.15, 0.02, 0],
        ["left", front + 0.0155 * 0.1, 0.02, 0.0155 * 0.1 * 0.00375],
        ["right", front + 0.0155 * 0.1, 0.02, -0.0155 * 0.1 * 0.00375],
        ["both", front + 0.008 * 0.1, 0.02, 0],
        ["black", 0.014 * 0.099, 0.032, 0],
      ] as const) {
        const { mass, centre } = weigh(id);
        assert.ok(Math.abs(mass - kg(area, height)) <= 1e-9, `${id}: ${mass} kg`);
        assert.ok(Math.abs(centre[0] - moment / area) <= 1e-9, `${id}: ${centre[0]}`);
      }
    },
  );
});
