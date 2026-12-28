import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLipstick as Lipstick } from "./AutoMovieArchetypeLipstick";

// The case of 21 by 74 mm lets 15 mm of the bullet out.
test("lays the reference lipstick down at its size and mass", () =>
  assertObjectPart(Lipstick.part(), {
    kg: 0.02,
    size: [0.021, 0.021, 0.089],
    tolerance: 2e-4,
  }));

test("lays a capped lipstick down and draws its cap off", () =>
  assertObjectPart(Lipstick.part({ capLength: 0.03, kg: 0.025 }), {
    kg: 0.025,
    size: [0.021, 0.021, 0.104],
    tolerance: 2e-4,
  }));

test("turns the bullet of a lipstick into its case", () =>
  readObjects({ stick: Lipstick.part({ capLength: 0.03 }) }, ({ site }) => {
    const face = (values = {}) => site("stick", "face", values).at;
    assertTriple(face(), [0, 0.0105, 0.089], "bullet out");
    assertTriple(face({ twist: 180 }), [0, 0.0105, 0.0815], "half a turn");
    assertTriple(face({ twist: 360 }), [0, 0.0105, 0.074], "bullet in");
    assertTriple(face({ cap: 0.03 }), [0, 0.0105, 0.089], "the cap leaves it");
    // The cap is hollow for 22.5 mm of its 30 mm.
    assertTriple(site("stick", "capGrip").at, [0, 0.0105, 0.08525], "cap on");
    assertTriple(site("stick", "capGrip", { cap: 0.03 }).at, [0, 0.0105, 0.11525], "cap off");
    assertTriple(site("stick", "grip", { twist: 360 }).at, [0, 0.0105, 0.04995], "case");
  }));

test("draws the sizes of a lipstick", () =>
  assertDrawnSizes((drawn) => Lipstick.part(drawn), {
    caseLength: { band: trialBand(0.06, 0.09), read: ({ site }) => site("face")[2] - 0.015 },
    width: { band: trialBand(0.018, 0.025), read: ({ site }) => 2 * site("face")[1] },
    capLength: {
      band: trialBand(0.02, 0.05),
      read: ({ extent, site }) => extent.max.z - site("face")[2] + 0.015,
    },
  }));

test("weighs a lipstick of the reference size by its plastic and wax", () =>
  readObjects({ same: Lipstick.part({ tipDiameter: 0.0126 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.02) <= 0.0006, `${mass} kg`);
  }));
