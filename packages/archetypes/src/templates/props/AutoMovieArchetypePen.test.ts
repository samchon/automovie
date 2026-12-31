import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePen } from "./AutoMovieArchetypePen";

const BUTTON = { length: 0.008, diameter: 0.005, travel: 0.004 } as const;

// The clip of high detail stands out to one side, so the width is not checked.
test("lays the reference pen down at its size and mass", () =>
  assertObjectPart(AutoMovieArchetypePen.part(), {
    kg: 0.007,
    size: [undefined, 0.009, 0.147],
    tolerance: 2e-4,
  }));

test("lays a click pen down and presses its button", () =>
  assertObjectPart(AutoMovieArchetypePen.part({ clickButton: BUTTON, kg: 0.01 }), {
    kg: 0.01,
    size: [undefined, 0.009, 0.155],
    tolerance: 2e-4,
  }));

test("sinks the button of a pen toward its tip while the grip stays", () =>
  readObjects({ pen: AutoMovieArchetypePen.part({ clickButton: BUTTON }) }, ({ site }) => {
    const pad = site("pen", "clickButtonPad");
    assertTriple(pad.at, [0, 0.0045, -0.008], "button out");
    assertTriple(pad.out, [0, 0, -1], "the thumb presses from behind");
    const pressed = { clickButton: 0.004 };
    assertTriple(site("pen", "clickButtonPad", pressed).at, [0, 0.0045, -0.004], "button in");
    assertTriple(site("pen", "grip", pressed).at, [0, 0.0045, 0.117], "grip");
    assertTriple(site("pen", "face", pressed).at, [0, 0.0045, 0.147], "tip");
    assert.throws(() => site("pen", "face", { clickButton: 0.0041 }), "no further than its travel");
  }));

test("draws the sizes of a pen", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypePen.part(drawn), {
    length: { band: trialBand(0.12, 0.16), read: ({ site }) => site("face")[2] },
    thickness: { band: trialBand(0.007, 0.014), read: ({ site }) => 2 * site("face")[1] },
    pinch: {
      band: trialBand(0.025, 0.04),
      read: ({ site }) => site("face")[2] - site("grip")[2],
    },
  }));

test("weighs a pen of the reference size by its filled barrel", () =>
  readObjects({ same: AutoMovieArchetypePen.part({ length: 0.147 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.007) <= 7e-5, `${mass} kg`);
  }));

test("exposes stationary clickButton site and rejects invalid point or button geometry", () => {
  readObjects({ pen: AutoMovieArchetypePen.part({ clickButton: BUTTON }) }, ({ site }) => {
    assertTriple(site("pen", "clickButton").at, [0, 0.0045, -0.008], "stationary clickButton");
  });
  for (const params of [
    { pointLength: 0.02, pinch: 0.01 },
    { pinch: 0.2 },
    { tipDiameter: 0.02 },
    { clickButton: { ...BUTTON, diameter: 0.012 } },
  ]) {
    assert.throws(() => readObjects({ bad: AutoMovieArchetypePen.part(params) }, ({ weigh }) => weigh("bad")));
  }
});
