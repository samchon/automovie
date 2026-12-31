import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCigarette } from "./AutoMovieArchetypeCigarette";

test("lays the reference cigarette down at its size and mass", () =>
  assertObjectPart(AutoMovieArchetypeCigarette.part(), { kg: 0.0009, size: [0.0079, 0.0079, 0.084] }));

test("holds a cigarette behind its filter, between the lips and the flame", () =>
  readObjects({ stick: AutoMovieArchetypeCigarette.part({ pinch: 0.5 }) }, ({ site }) => {
    const [mouth, grip, flame] = ["mouth", "grip", "flame"].map((name) => site("stick", name));
    assertTriple(mouth!.at, [0, 0.00395, 0], "mouth");
    assertTriple(mouth!.out, [0, 0, -1], "the lips take it from behind");
    assertTriple(grip!.at, [0, 0.00395, 0.025 + 0.0295], "grip at half of the paper");
    assertTriple(grip!.along, [0, 0, 1], "grip runs along it");
    assertTriple(flame!.at, [0, 0.00395, 0.084], "lit end");
    assertTriple(flame!.out, [0, 0, 1], "the ember looks away");
  }));

test("draws the sizes of a cigarette", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeCigarette.part({ ...drawn, pinch: 0.2 }), {
    length: { band: trialBand(0.07, 0.1), read: ({ site }) => site("flame")[2] },
    diameter: { band: trialBand(0.005, 0.009), read: ({ site }) => 2 * site("mouth")[1] },
    filter: {
      band: trialBand(0.02, 0.03),
      read: ({ site }) => (site("grip")[2] - 0.2 * site("flame")[2]) / 0.8,
    },
  }));

test("weighs a cigarette of the reference size by its tobacco", () =>
  readObjects({ same: AutoMovieArchetypeCigarette.part({ length: 0.084 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.0009) <= 9e-6, `${mass} kg`);
  }));
