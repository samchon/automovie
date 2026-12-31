import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertStacks } from "../../../internal/test/equipment-parts/assertStacks";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeGamingChip } from "./AutoMovieArchetypeGamingChip";

test("lays the reference chip flat at its size and mass", () =>
  assertObjectPart(AutoMovieArchetypeGamingChip.part(), { kg: 0.01, size: [0.039, 0.0033, 0.039] }));

test("holds a gaming chip round its rim and stacks another on it", () => {
  readObjects({ chip: AutoMovieArchetypeGamingChip.part() }, ({ site }) => {
    const { at, along } = site("chip", "grip");
    assertTriple(at, [0, 0.00165, 0], "grip");
    assertTriple(along, [0, 1, 0], "the fingers close round the upright axis");
  });
  assertStacks(AutoMovieArchetypeGamingChip.part(), 0.0033);
});

test("draws the sizes of a gaming chip", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeGamingChip.part(drawn), {
    diameter: { band: trialBand(0.03, 0.05), read: ({ extent }) => extent.max.x - extent.min.x },
    thickness: { band: trialBand(0.002, 0.004), read: ({ site }) => site("top")[1] },
  }));

test("weighs a gaming chip of the reference size by its filled plastic", () =>
  readObjects({ same: AutoMovieArchetypeGamingChip.part({ diameter: 0.039 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.01) <= 1e-4, `${mass} kg`);
  }));
