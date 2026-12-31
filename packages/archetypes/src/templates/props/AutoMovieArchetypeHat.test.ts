import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { buildPart } from "../../internal/test/archetypes/buildPart";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import * as equipment from "../../models/props/equipment/AutoMovieArchetypeHat";
import { AutoMovieArchetypeHat } from "./AutoMovieArchetypeHat";

test("adds two drawn brim widths to the crown diameter", () =>
  assertDrawnSizes(({ headRound }) => AutoMovieArchetypeHat.part({
    style: "brimHat",
    headRound,
    brim: { operator: "*", left: 0.1, right: headRound },
    build: { pinch: 0.01 },
  }), {
    headRound: {
      band: trialBand(0.52, 0.62),
      read: ({ site }) => (site("frontBrim")[2] + 0.01) / (0.5 / Math.PI + 0.1),
    },
  }));

test.each(AutoMovieArchetypeHat.STYLES)(
  "stands a %s hat on y = 0 at its reference height and mass with all 6 sites",
  (style) => {
    const ref = AutoMovieArchetypeHat.REFERENCE[style];
    const part = AutoMovieArchetypeHat.part({ style } as AutoMovieArchetypeHat.IPartParams);
    assertObjectPart(part, {
      kg: ref.mass,
      size: [undefined, ref.height, undefined],
      tolerance: 2e-3,
    });
    const compiler = new AutoMovieCompiler();
    try {
      const built = buildPart(compiler, part);
      assert.deepEqual(built.told, []);
      assert.deepEqual(built.sites, ["band", "crownTop", "frontBrim", "grip", "leftBrim", "wear"]);
    } finally {
      compiler.close();
    }
  },
);

test("supports yielding knitted beanie and downward wear socket", () => {
  const beanie = AutoMovieArchetypeHat.part({
    style: "beanie",
    knit: { fabric: { bending: 1e-4 }, source: "wool knit" },
  });
  assertObjectPart(beanie, { kg: AutoMovieArchetypeHat.REFERENCE.beanie.mass, tolerance: 2e-3 });
  return readObjects({ beanie }, ({ site }) => {
    assertTriple(site("beanie", "wear").out, [0, -1, 0], "wear out");
    assertTriple(site("beanie", "crownTop").at, [0, AutoMovieArchetypeHat.REFERENCE.beanie.height, 0], "crownTop");
  });
});

test("carries the two visor pinches on opposite sides of the selected station", () => {
  const choice = {
    style: "baseballCap",
    depth: 0.18,
    visorLength: 0.08,
    thickness: 0.004,
    build: {
      arch: 0.25,
      pinch: 0,
      outline: [
        { turn: 30, reach: 0.8, rise: 0.75 },
        { turn: 55, reach: 0.15, rise: 0 },
      ],
    },
  } as const;
  const cap = prepareArchetype(equipment.AutoMovieArchetypeHat.create({ ...AutoMovieArchetypeHat.REFERENCE.baseballCap, ...choice }));
  readObjects({ cap: AutoMovieArchetypeHat.part(choice) }, ({ site }) => {
    for (const [id, x] of [["grip", -0.077], ["leftBrim", 0.077]] as const) {
      const z = 0.154 * Math.sqrt(3) / 2;
      const point = cap.site(id);
      assertTriple([point.x, point.y, point.z], [x, 0.017, z], id);
      assertTriple(site("cap", id).at, [x, 0.017, z], id);
    }
    assertTriple(site("cap", "frontBrim").at, [0, 0.022, 0.17], "centre");
  });
});

test("an absent visor station leaves the crown and front contact without substituting a pinch", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const outline = [{ turn: 30, reach: 0.8, rise: 0.75 }, { turn: 60, reach: 0.25, rise: 0 }];
    for (const pinch of [-1, 0.5, outline.length, 0x1_0000_0000]) {
      const choice = { style: "baseballCap", build: { outline, pinch } } as const;
      const model = compiler.model.compile(equipment.AutoMovieArchetypeHat.create({ ...AutoMovieArchetypeHat.REFERENCE.baseballCap, ...choice }));
      assert.ok(!model.success && model.value);
      const finding = [["pinch", pinch]];
      assert.deepEqual(model.errors.map(({ path, value }) => [path.split(".").at(-1), value]), finding);
      const kept = ["band", "crownTop", "frontBrim", "wear"];
      assert.deepEqual(model.value.model.affordances.map(({ id }) => id).sort(), kept);
      const part = buildPart(compiler, AutoMovieArchetypeHat.part(choice));
      assert.deepEqual(part.told, finding);
      assert.deepEqual(part.sites, kept);
      assert.ok(Math.abs(part.mass - AutoMovieArchetypeHat.REFERENCE.baseballCap.mass) <= 1e-9);
    }
  } finally {
    compiler.close();
  }
});
