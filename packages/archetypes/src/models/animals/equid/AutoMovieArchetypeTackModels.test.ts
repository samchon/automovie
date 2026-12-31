import type { IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeGroomingBrush } from "./AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeHalter } from "./AutoMovieArchetypeHalter";
import { AutoMovieArchetypeHobble } from "./AutoMovieArchetypeHobble";
import { AutoMovieArchetypePackLoad } from "./AutoMovieArchetypePackLoad";

function painted(
  { parts, materials }: Pick<IAutoMovieModelPublication.IRest, "parts" | "materials">,
  name: string,
  color: string,
): string[] {
  const pieces = parts.filter((part) => part.name === name || part.id === name);
  const shown = pieces.map((part) => {
    const material = materials.find(({ id }) => id === part.material);
    assert.ok(material, name);
    return material;
  }).filter(({ opacity }) => opacity > 0);
  assert.ok(shown.length, name);
  for (const material of shown) assert.equal(material.baseColor.hex, color, name);
  return pieces.map(({ id }) => id);
}

for (const detail of ["low", "high"] as const) {
  test(`the ${detail} brush puts the grip above its own back and bristles`, () => {
    const colors = { back: "#462901", bristles: "#823710" };
    for (const [model, length, width, bristle] of [
      ["covalliero", 0.17, 0.08, 0.03], ["eziGroom", 0.2, 0.085, 0.025], ["specimen", 0.18, 0.07, 0.018],
    ] as const) {
      const sizes = model === "specimen" ? { length, width, bristle } : {};
      const brush = prepareArchetype(AutoMovieArchetypeGroomingBrush.create({
        id: "stable", model, colors, backThickness: 0.016, mass: 0.24, detail, ...sizes,
      }, 1), { tables: ["extent", "pose"] });
      assert.equal(brush.model.id, "stable");
      assertNear(brush.model.properties!.mass, 0.24, "brush");
      const back = painted(brush.model, "back", colors.back);
      const tufts = painted(brush.model, "bristles", colors.bristles);
      for (const parts of [back, tufts]) {
        assertNear(archetypeExtent(brush.reader, "x", parts).size, width, "width");
        assertNear(archetypeExtent(brush.reader, "z", parts).size, length, "length");
      }
      assertNear(archetypeExtent(brush.reader, "y", tufts).high, bristle, "bristle depth");
      assertNear(archetypeExtent(brush.reader, "y", back).low, bristle, "back seated");
      assertNear(brush.site("face").y, 0, "face");
      assertNear(brush.site("grip").y, bristle + 0.016, "grip");
    }
  });

  test(`the ${detail} halter keeps the cheeks between the loops when the buckle opens`, () => {
    const colors = { strap: "#372609", buckle: "#556677" };
    const buckle = { length: 0.044, width: 0.048, thickness: 0.005 };
    const build = { width: 0.04, thickness: 0.008, noseband: 0.65, open: 90, mass: 0.8, buckle };
    const head = { length: 0.6, radius: 0.1 };
    const params = { id: "bridle", colors, build, detail };
    const one = AutoMovieArchetypeHalter.create({ ...head, ...params });
    assert.deepEqual(AutoMovieArchetypeHalter.create(head, params), one);
    const { model, reader, site, publication } = prepareArchetype(one, { tables: ["pose", "extent"] });
    assert.equal(model.id, "bridle");
    assertNear(model.properties!.mass, 0.8, "halter");
    const clasp = painted(model, "buckle", colors.buckle);
    const size = (axis: "x" | "y" | "z") => archetypeExtent(reader, axis, clasp).size;
    assertTriple([size("x"), size("y"), size("z")], [0.044, 0.048, 0.005], "buckle");
    const open = { open: [90] };
    assert.notDeepEqual(site("grip", open), site("grip"));
    assert.deepEqual(site("seat", open), site("seat"));
    assert.deepEqual(reader.joints.find(({ id }) => id === "open")?.axes[0]?.range, [0, 90]);
    for (const side of ["left", "right"]) {
      const cheek = painted(model, "cheek-" + side, colors.strap);
      const nose = painted(model, "noseband-" + side, colors.strap);
      const crown = painted(model, "crown-" + side, colors.strap);
      const band = archetypeExtent(reader, "y", nose, open);
      const strap = archetypeExtent(reader, "y", cheek, open);
      assertNear(band.high, 0.41, "noseband edge");
      assertNear(strap.high, band.low, "nose seam");
      assertNear(strap.low, archetypeExtent(reader, "y", crown, open).high, "crown seam");
      assertNear(archetypeExtent(reader, "x", cheek).size, 0.008, "leather thickness");
    }
    assert.deepEqual(requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "yields" })), {});
    const sheet = { fabric: { bending: 2e-5, warp: 4000, weft: 3000 }, source: "Authored test webbing." };
    const soft = prepareArchetype(AutoMovieArchetypeHalter.create(head, { ...params, sheet }));
    const yields = requireArchetypeFixture(archetypeFamilyCompiler.model.product(soft.publication, { type: "yields" }));
    assert.equal(Object.keys(yields).length, 10);
    assert.deepEqual(yields["crown-dorsal"], {
      type: "sheet", ...sheet, along: "x", held: ["grip"], carries: ["buckle"],
    });
    for (const side of ["left", "right"])
      assert.deepEqual(yields["cheek-" + side], { type: "sheet", ...sheet, along: "y", held: ["seat"] });
  });

  test(`a ${detail} hobble spans only the clear distance between the cuffs`, () => {
    const colors = { cuff: "#301405", strap: "#c6b490" };
    const build = { width: 0.05, thickness: 0.006, cord: 0.004, mass: 0.56 };
    const params = { id: "pair", strap: 0.4, detail, colors, build };
    const pair = AutoMovieArchetypeHobble.create(0.04, params);
    assert.deepEqual(pair, AutoMovieArchetypeHobble.create({ cannon: 0.04, ...params }));
    const { model, reader, line } = prepareArchetype(pair, { tables: ["extent", "span"] });
    assert.equal(model.id, "pair");
    assertNear(model.properties!.mass, 0.56, "pair");
    assertNear(model.dimensions.cuffDiameter!, 0.092, "outer diameter");
    for (const [side, center] of [["left", 0.2], ["right", -0.2]] as const) {
      const cuff = painted(model, side + "Cuff", colors.cuff);
      const across = archetypeExtent(reader, "x", cuff);
      assertNear(across.low, center - 0.046, "cuff edge");
      assertNear(across.high, center + 0.046, "cuff edge");
      assertNear(archetypeExtent(reader, "y", cuff).size, 0.05, "cuff width");
    }
    painted(model, "strap", colors.strap);
    assert.equal(model.spans.find(({ id }) => id === "strap")?.radius, 0.004);
    const span = line("strap");
    assertNear(span.from.x, 0.154, "left inner face");
    assertNear(span.to.x, -0.154, "right inner face");
  });

  test(`a ${detail} pack box sits on either face and reports both pad overruns`, () => {
    const pad = { ...EQUID_INPUTS.equipment.pack.pack, along: 0.52, across: 0.6 };
    const load = { id: "luggage", color: "#842310", length: 0.52, height: 0.3, thickness: 0.18, mass: 14, detail };
    const { models } = AutoMovieArchetypePackLoad.prepare(pad, load);
    for (const box of [models.leftLoad, models.rightLoad]) {
      const { model, reader, site } = prepareArchetype(box, { tables: ["extent", "pose"] });
      assert.equal(model.id, "luggage");
      assertNear(model.properties!.mass, 14, "one box");
      const parts = painted(model, "load", load.color);
      assertNear(archetypeExtent(reader, "x", parts).size, 0.52, "along the back");
      assertNear(archetypeExtent(reader, "z", parts).size, 0.3, "down the side");
      assertNear(archetypeExtent(reader, "y", parts).low, site("rest").y, "on the pad");
      assertNear(archetypeExtent(reader, "y", parts).high, 0.18, "outer face");
    }
    const short = AutoMovieArchetypePackLoad.prepare({ ...pad, along: 0.51, across: 0.58 }, load);
    const faults = requireDrawnFaults(archetypeFamilyCompiler.model.compile(short.models.leftLoad));
    for (const field of ["length", "height"])
      assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
  });
}
