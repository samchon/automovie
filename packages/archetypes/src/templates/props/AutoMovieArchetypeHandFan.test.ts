import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import * as equipment from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { AutoMovieArchetypeHandFan } from "./AutoMovieArchetypeHandFan";

// The rivet stands 7 mm over the blades' feet and one blade's thickness past the 21 blades.
test("stands the closed folding fan on its feet and opens it", () =>
  assertObjectPart(AutoMovieArchetypeHandFan.part(), {
    kg: 0.05,
    size: [0.036, 0.237, 0.022],
    tolerance: 2e-4,
  }));

test("opens the last blade of the folding fan and the middle one by half as much", () =>
  readObjects({ fan: AutoMovieArchetypeHandFan.part() }, ({ site }) => {
    const open = { spread: 90 };
    assertTriple(site("fan", "tip", open).at, [-0.23, 0.007, 0.02], "last blade");
    // The face stands at the middle of the leaf, from 92 mm to 230 mm from the rivet.
    const reach: number = 0.161 * Math.SQRT1_2;
    assertTriple(site("fan", "face", open).at, [-reach, 0.007 + reach, 0.0205], "middle blade");
    assertTriple(site("fan", "grip", open).at, [0.007, 0.053, 0.01], "the first guard stays");
  }));

test("draws the radius and the width of the folding fan", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeHandFan.part({ ...drawn, ribs: 3 }), {
    radius: { band: trialBand(0.18, 0.28), read: ({ extent }) => extent.max.y - 0.007 },
    leafWidth: {
      band: trialBand(0.03, 0.05),
      read: ({ extent }) => extent.max.x - extent.min.x,
    },
  }));

// The blade of 110 mm radius stands on the handle of 120 mm.
test("stands the paddle fan on its handle", () => {
  const fan = AutoMovieArchetypeHandFan.part({ kind: "paddle" });
  assertObjectPart(fan, { kg: 0.06, size: [0.22, 0.34, 0.018], tolerance: 2e-3 });
  readObjects({ fan }, ({ site }) => {
    const face = site("fan", "face");
    assertTriple(face.at, [0, 0.23, 0.0015], "face");
    assertTriple(face.out, [0, 0, 1], "it moves air to the front");
    assertTriple(site("fan", "tip").at, [0, 0.34, 0], "tip");
  });
});

test("draws the handle and the blade of the paddle fan", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeHandFan.part({ ...drawn, kind: "paddle" }), {
    handleLength: {
      band: trialBand(0.1, 0.16),
      read: ({ site }) => 2 * site("face")[1] - site("tip")[1],
    },
    bladeRadius: {
      band: trialBand(0.09, 0.13),
      read: ({ site }) => site("tip")[1] - site("face")[1],
    },
  }));

test("weighs the fans of the reference sizes by their matter", () =>
  readObjects(
    {
      folding: AutoMovieArchetypeHandFan.part({ ribs: 21 }),
      paddle: AutoMovieArchetypeHandFan.part({ kind: "paddle", thickness: 0.003 }),
      told: AutoMovieArchetypeHandFan.part({ ribs: 9, kg: 0.03 }),
    },
    ({ weigh }) => {
      for (const [id, kg] of [["folding", 0.05], ["paddle", 0.06], ["told", 0.03]] as const) {
        const { mass } = weigh(id);
        assert.ok(Math.abs(mass - kg) <= 0.03 * kg, `${id}: ${mass} kg`);
      }
    },
  ));

test("opens two guards without an intermediate blade and rejects a fractional rib", () => {
  const fan = (ribs: number) => equipment.AutoMovieArchetypeHandFan.create({ ...AutoMovieArchetypeHandFan.REFERENCE.folding, kind: "folding", ribs });
  const { site } = prepareArchetype(fan(2));
  const tip = site("tip", { spread: [90] });
  assertTriple([tip.x, tip.y, tip.z], [-0.23, 0.007, 0.001], "outer guard");
  assertArchetypeFault(fan(2.5), /rib|whole|integer/i);
});
