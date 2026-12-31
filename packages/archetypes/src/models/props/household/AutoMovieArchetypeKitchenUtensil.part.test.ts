import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeKitchenUtensil } from "./AutoMovieArchetypeKitchenUtensil";

test("lays a peeler on its handle and turns a blade that swivels", () => {
  assertObjectPart(AutoMovieArchetypeKitchenUtensil.part(), { kg: 0.06, tolerance: 1e-4 });
  const swivels = AutoMovieArchetypeKitchenUtensil.part({ swivel: 40 });
  assertObjectPart(swivels, { kg: 0.06, tolerance: 1e-4 });
  readObjects({ peeler: swivels }, ({ site }) => {
    assertTriple(site("peeler", "bladeEdge").at, [0, 0.011, 0.16 + 0.00032], "edge");
    const turn: number = (40 * Math.PI) / 180;
    assertTriple(
      site("peeler", "bladeEdge", { swivel: 40 }).out,
      [0, -Math.sin(turn), Math.cos(turn)],
      "way of the edge",
    );
  });
});

test("stands a grater on its base under its handle", () =>
  assertObjectPart(AutoMovieArchetypeKitchenUtensil.part({ kind: "grater" }), {
    kg: 0.3,
    // The teeth of the holes stand 3.6 mm and up to a sheet's thickness out of the face.
    size: [0.11, 0.22 + 0.05 + 0.008, undefined],
    tolerance: 1e-4,
  }));

test("lays a rolling pin on the barrel that rolls between its handles", () => {
  const pin = AutoMovieArchetypeKitchenUtensil.part({ kind: "rollingPin" });
  assertObjectPart(pin, {
    kg: 0.7,
    size: [0.25 + 2 * 0.11, 0.06, 0.06],
    tolerance: 1e-3,
    bare: ["roll"],
  });
  readObjects({ pin }, ({ site }) => {
    for (const roll of [0, 250]) {
      assertTriple(site("pin", "leftGrip", { roll }).at, [0.18, 0.03, 0], "left");
      assertTriple(site("pin", "rightGrip", { roll }).at, [-0.18, 0.03, 0], "right");
    }
  });
});

test("lays a spatula on its slotted blade", () => {
  const spatula = AutoMovieArchetypeKitchenUtensil.part({ kind: "spatula" });
  assertObjectPart(spatula, {
    kg: 0.09,
    size: [0.075, 0.012, 0.14 + 0.06 + 0.1],
    tolerance: 1e-4,
  });
  readObjects({ spatula }, ({ site }) =>
    assertTriple(site("spatula", "workingFace").at, [0, 0.0015, 0.25], "blade"),
  );
});

test("lays a whisk on its butt and the belly of its loops", () => {
  for (const loops of [6, 5]) {
    const whisk = AutoMovieArchetypeKitchenUtensil.part({ kind: "whisk", kg: 0.1, loops });
    assertObjectPart(whisk, { kg: 0.1, tolerance: 2e-4 });
    readObjects({ whisk }, ({ site }) => {
      const { at, out } = site("whisk", "workingFace");
      // From the middle of the butt the axis rises to the ball that the loops lie on.
      const sine: number = (0.0375 + 0.0011 - 0.012) / (0.12 + 0.1225 - 0.012);
      const way: number = 0.28 + 0.0011 - 0.012;
      assertTriple(out, [0, sine, Math.sqrt(1 - sine ** 2)], "axis");
      assertTriple(at, [0, 0.012 + way * out[1], 0.012 + way * out[2]], "tip");
    });
  }
});

test("closes both arms of the tongs until their tips meet", () => {
  const tongs = AutoMovieArchetypeKitchenUtensil.part({ kind: "tongs" });
  assertObjectPart(tongs, { kg: 0.11, tolerance: 1e-4 });
  readObjects({ tongs }, ({ site }) => {
    assertTriple(site("tongs", "leftTip").at, [0.0376, 0.009, 0.25], "open");
    // The tip's inner side, 28.6 mm outside the hinge, turns until it is 9 mm inside of it.
    const [reach, across]: readonly [number, number] = [Math.hypot(0.25, 0.0286), 0.009];
    const leftArm: number =
      ((Math.atan(0.0286 / 0.25) + Math.asin(across / reach)) * 180) / Math.PI;
    const shut = [0, 0.009, Math.sqrt(reach ** 2 - across ** 2)] as const;
    assertTriple(site("tongs", "leftTip", { leftArm }).at, shut, "left tip shut");
    assertTriple(site("tongs", "rightTip", { leftArm }).at, shut, "right tip shut");
    assert.throws(() => site("tongs", "leftTip", { leftArm: leftArm + 1 }));
  });
});

test.each([[2, 3], [4, 2]] as const)("spaces %d columns by %d rows across the grater", (columns, rows) => {
  const size = { width: 0.15, height: 0.24, depth: 0.09, handleRise: 0.06 };
  const options = { kind: "grater", ...size, columns, rows } as const;
  const grater = prepareArchetype(AutoMovieArchetypeKitchenUtensil.create({
    ...AutoMovieArchetypeKitchenUtensil.REFERENCE.grater, ...options,
  }), { tables: ["extent"], sites: [] });
  const teeth = grater.model.parts.filter(({ id }) => id.startsWith("tooth"));
  assert.equal(teeth.length, columns * rows);
  for (let column = 0; column < columns; ++column) {
    const x = size.width * ((column + 1) / (columns + 1) - 0.5);
    let previous: number | undefined;
    for (let row = 0; row < rows; ++row) {
      const id = `tooth${column}-${row}`;
      const span = archetypeExtent(grater.reader, "x", [id]);
      assertNear((span.high + span.low) / 2, x, id);
      const y = archetypeExtent(grater.reader, "y", [id]).low;
      if (previous !== undefined) assertNear(y - previous, size.height / (rows + 1), id);
      previous = y;
    }
  }
  readObjects({ grate: AutoMovieArchetypeKitchenUtensil.part(options) }, ({ compiler, site }) => {
    const scene = requireArchetypeFixture(compiler.model.product(
      { type: "reference", target: "part-model", id: "grate" }, { type: "scene" },
    ));
    const cutters = scene.parts.flatMap(({ id }) => id.match(/tooth\d+Row\d+/g) ?? []);
    const names = new Set(cutters);
    assert.equal(names.size, rows * columns);
    for (let i = 0; i < columns; ++i)
      for (let j = 0; j < rows; ++j) assert.ok(names.has(`tooth${i}Row${j}`));
    assertTriple(site("grate", "grip").at, [0, 0.3, 0], "handle above the box");
    assertTriple(site("grate", "grateFace").at, [0, 0.12, 0.045], "cutting face");
    assertNear(grater.affordance("grip").frame.translation.y, 0.3, "handle height");
    assertNear(grater.affordance("grateFace").frame.translation.z, 0.045, "face depth");
  });
});

test("reports the supplied fractional count on each kitchen model", () => {
  const { grater, spatula, whisk } = AutoMovieArchetypeKitchenUtensil.REFERENCE;
  for (const [field, params] of [
    ["rows", { kind: "grater", ...grater, rows: 2.5 }],
    ["columns", { kind: "grater", ...grater, columns: 2.5 }],
    ["slots", { kind: "spatula", ...spatula, slots: 2.5 }],
    ["loops", { kind: "whisk", ...whisk, loops: 2.5 }],
  ] as const) {
    const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeKitchenUtensil.create(params));
    assert.ok(!result.success, field);
    assert.ok(result.errors.some((error) =>
      error.segments.includes(field) && error.value === 2.5,
    ), field);
  }
});

test("each slot removes one measured strip of steel from the blade", () => {
  const blade = { kind: "spatula", bladeWidth: 0.08, bladeLength: 0.12, bladeThickness: 0.002,
    slotWidth: 0.004, slotLength: 0.05 } as const;
  readObjects({
    plain: AutoMovieArchetypeKitchenUtensil.part({ ...blade, slots: 0 }),
    pair: AutoMovieArchetypeKitchenUtensil.part({ ...blade, slots: 2 }),
    four: AutoMovieArchetypeKitchenUtensil.part({ ...blade, slots: 4 }),
  }, ({ weigh, site }) => {
    const removed = 7850 * 0.004 * 0.05 * 0.002;
    for (const [id, slots] of [["pair", 2], ["four", 4]] as const) {
      assertNear(weigh("plain").mass - weigh(id).mass, slots * removed, id);
      assertTriple(site(id, "workingFace").at, [0, 0.002, 0.26], "blade centre");
    }
  });
  assertPartColorChange((steel) => AutoMovieArchetypeKitchenUtensil.part({ kind: "spatula", colors: { steel } }));
});

test("the supplied turning sets the two handles outside the revolving barrel", () => {
  const pin = AutoMovieArchetypeKitchenUtensil.part({
    kind: "rollingPin", handleLength: 0.09, handleDiameter: 0.04, barrelDiameter: 0.08,
    handle: [{ at: 0, radius: 0.5 }, { at: 0.5, radius: 0.8 }, { at: 1, radius: 0.6 }],
  });
  readPartPieces(pin, (extent) => {
    for (const side of ["leftHandle", "rightHandle"]) {
      assertNear(extent(side).x.size, 0.09, "handle length");
      assertNear(extent(side).y.size, 0.032, "widest turning");
    }
  });
  readObjects({ pin }, ({ site }) => {
    for (const roll of [-180, 0, 90, 360]) {
      assertTriple(site("pin", "leftGrip", { roll }).at, [0.17, 0.04, 0], "left handle");
      assertTriple(site("pin", "rightGrip", { roll }).at, [-0.17, 0.04, 0], "right handle");
    }
  });
});
