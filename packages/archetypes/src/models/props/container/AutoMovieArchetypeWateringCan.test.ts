import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { drawnPoints } from "../../../internal/test/archetypes/drawnPoints";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeWateringCan } from "./AutoMovieArchetypeWateringCan";

const stream = { flow: 0.00012, speed: 0.6, falls: 0.27, color: "#4382ac" };

test("the rose has the same holes dry and pouring, with one outlet per hole", () => {
  for (const rows of [1, 2]) {
    const sizes = { ...AutoMovieArchetypeWateringCan.REFERENCE, build: { rows, reach: 0.6, hole: 0.07 } };
    const dry = AutoMovieArchetypeWateringCan.create(sizes);
    const wet = AutoMovieArchetypeWateringCan.create({ ...sizes, stream });
    for (const declaration of [dry, wet]) {
      const grid = declaration.groups?.find(({ index }) => index === "row");
      const column = grid?.each?.groups?.find(({ index }) => index === "column");
      assert.ok(grid && column);
      assert.deepEqual(grid.count, {
        name: "rows", value: rows, least: 1, most: 0xffff_ffff, reason: "A rose has a row of holes.",
      });
      assert.deepEqual(column.count, grid.count);
      assert.equal(column.each?.holes?.rosePlate?.length, 1);
      assert.equal(column.each?.outputs?.length ?? 0, declaration === dry ? 0 : 1);
    }
    const can = prepareArchetype(dry, { tables: ["mesh", "pose"], sites: ["roseHead"] });
    const face = drawnPoints(dry, can)("rosePlate");
    assert.deepEqual(drawnPoints(wet)("rosePlate"), face);
    const centre = can.site("roseHead");
    const scene = requireArchetypeFixture(archetypeFamilyCompiler.model.product(wet, { type: "scene" }));
    const outlets = scene.outputs ?? [];
    assert.equal(outlets.length, rows * rows);
    for (const [index, { channel, to, factor }] of outlets.entries()) {
      assert.equal(channel, "pouring");
      assert.equal(to.type, "stream");
      assert.equal(to.part, `stream-${index}`);
      assert.deepEqual([factor, to.speed, to.falls], [stream.flow / outlets.length, 0.6, 0.27]);
      const at = scene.parts.find(({ id }) => id === to.part)?.transform?.translation;
      assert.ok(at);
      // On a 29.5 mm plate each corner is 17.7 mm off both axes. Each hole is 2.065 mm in radius.
      assertNear(Math.hypot(at.x - centre.x, at.y - centre.y, at.z - centre.z),
        rows === 1 ? 0 : Math.SQRT2 * 0.0177, to.part);
      const rim = face.filter(({ x, y, z }) =>
        Math.abs(Math.hypot(x - at.x, y - at.y, z - at.z) - 0.002065) <= 1e-9);
      assert.ok(rim.length >= 6, `missing pierced rim at ${to.part}`);
    }
  }
});

test("a bad rose count is reported once even when the same rows drive the water", () => {
  for (const rows of [0, 1.5]) {
    for (const pouring of [false, true]) {
      const declaration = AutoMovieArchetypeWateringCan.create({ ...AutoMovieArchetypeWateringCan.REFERENCE, build: { rows }, ...(pouring ? { stream } : {}) });
      assert.equal(declaration.groups?.find(({ index }) => index === "row")?.count.value, rows);
      const result = archetypeFamilyCompiler.model.compile(declaration);
      const faults = requireDrawnFaults(result);
      assert.deepEqual(faults.map(({ segments, value }) => [segments.at(-1), value]), [["rows", rows]]);
      assert.ok(result.value);
      const { parts, affordances } = result.value.model;
      assert.ok(parts.some(({ name }) => name === "rosePlate"));
      assert.ok(!parts.some(({ name }) => name?.startsWith("stream-")));
      for (const site of ["rearGrip", "topGrip", "mouth", "roseHead", "fillMouth"])
        assert.ok(affordances.some(({ id }) => id === site), site);
    }
  }
});

test("requires the hollow root of a watering can's spout to cover both outlet corners", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const scene = (spoutRootDiameter: number, bodyDiameter = 0.2) => compiler.model.product(
      AutoMovieArchetypeWateringCan.create({ ...AutoMovieArchetypeWateringCan.REFERENCE, spoutRootDiameter, bodyDiameter }),
      { type: "scene" },
    );
    // On a 200 mm body, the 16 degree opening has a half width of 13.917 mm.
    // At 52% of the bore radius the two half chords are 13.667 and 14.094 mm.
    const narrow = scene(0.038);
    assert.ok(!narrow.success);
    assert.match(JSON.stringify(narrow.errors), /root covers the outlet/);
    requireArchetypeFixture(scene(0.039));
    // A 220 mm body needs 15.309 mm of half chord at the same opening.
    const wider = scene(0.041, 0.22);
    assert.ok(!wider.success);
    assert.match(JSON.stringify(wider.errors), /root covers the outlet/);
    requireArchetypeFixture(scene(0.042, 0.22));
  } finally {
    compiler.close();
  }
});
