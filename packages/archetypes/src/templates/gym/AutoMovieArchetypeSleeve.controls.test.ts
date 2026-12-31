import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSketch } from "../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";

test("fits a labelled plate stack to two independently made limited sleeves", () => {
  const fit = { fitSpec: "training", clearance: [0.0002, 0.0006] } as const;
  const plate = AutoMovieArchetypeSleeve.plate({
    ...fit, sleeveDiameter: 0.04, boreDiameter: 0.0408, thickness: 0.026, outerDiameter: 0.3,
    material: "aluminium", color: "#224466", kg: 4, weight: { type: "measured", kg: 5 },
    drawing: { ...AutoMovieArchetypeSketch.revolve([
      { x: 0.0204, y: 0 }, { x: 0.15, y: 0 }, { x: 0.15, y: 0.024 },
      { x: 0.148, y: 0.026 }, { x: 0.0204, y: 0.026 },
    ]), closed: true },
  });
  const keyed = { ...plate, ports: { bore: plate.ports.base!, next: plate.ports.next! } };
  const sleeve = (outer = plate) => AutoMovieArchetypeSleeve.create({
    ...fit, diameter: 0.04, collarWidth: 0.03, length: 0.36, kg: 3,
    spinRange: [-45, 90], material: "iron", color: "#785624",
    plates: [{ key: "inner", part: keyed, port: "bore" }, { key: "outer", part: outer }],
    drawing: AutoMovieArchetypeSketch.revolve([
      { x: 0, y: 0 }, { x: 0.02, y: 0 }, { x: 0.02, y: 0.358 },
      { x: 0.018, y: 0.36 }, { x: 0, y: 0.36 },
    ]),
  });
  const bar = AutoMovieArchetypeSleeve.bar({
    between: 1.2, shaftDiameter: 0.03, grip: 0.8, hand: 0.14, shaftKg: 10,
    leftSleeve: sleeve(), rightSleeve: sleeve(), material: "composite", color: "#327144",
    drawing: AutoMovieArchetypeSketch.revolve([
      { x: 0, y: 0 }, { x: 0.014, y: 0 }, { x: 0.015, y: 0.002 },
      { x: 0.015, y: 1.2 }, { x: 0, y: 1.2 },
    ]),
  });
  const compiler = new AutoMovieCompiler();
  try {
    const loose = readPartProducts(compiler, plate);
    assert.deepEqual(loose.errors, []);
    assertNear(loose.weight!.mass, 5, "explicit weight replaces nominal kilograms");
    const grip = loose.sites!.find(({ id }) => id === "grip")?.surface;
    assert.ok(grip?.type === "line" && grip.closed);
    assertNear(grip.radius, 0.013, "plate half thickness");
    for (const { x, z } of grip.points) assertNear(Math.hypot(x, z), 0.15, "rim");
    const loaded = readPartProducts(compiler, sleeve());
    assert.deepEqual(loaded.errors, []);
    assertTriple(loaded.ports!.mount!.xyz, [0, 0.082, 0], "seat after both plates");
    assertTriple(loaded.ports!.end!.xyz, [0, 0.36, 0], "sleeve end");
    const full = readPartProducts(compiler, bar);
    assert.deepEqual(full.errors, []);
    assertNear(full.weight!.mass, 36, "shaft, two sleeves and four plates");
    assert.deepEqual(full.symmetries ?? [], []);
    for (const name of ["leftGrip", "rightGrip"]) {
      const held = full.sites!.find(({ id }) => id === name)?.surface;
      assert.ok(held?.type === "line");
      assertNear(held.points[1]!.x - held.points[0]!.x, 0.14, name);
      assertNear(held.radius, 0.015, name);
    }
    const colors = new Set(Object.values(full.looks!).map(({ color }) => color));
    const materials = new Set(Object.values(full.solids!).flat().map(({ material }) => material));
    for (const color of ["#224466", "#785624", "#327144"]) assert.ok(colors.has(color), color);
    assertPieceColors(full, {
      inner: "#224466",
      outer: "#224466",
      body: "#785624",
      shaft: "#327144",
    });
    for (const item of ["aluminium", "iron", "composite"]) assert.ok(materials.has(item), item);
  } finally {
    compiler.close();
  }
  readPart(sleeve(), (loaded) => {
    for (const spin of [-45, 0, 90]) {
      assertTriple(loaded.port("mount", { spin }).at, [0, 0.082, 0], "seat on axis");
      assertTriple(loaded.port("end", { spin }).along, [1, 0, 0], "fixed bearing");
    }
    loaded.refuses({ spin: -46 }, { spin: 91 });
  });
  const wide = AutoMovieArchetypeSleeve.plate({
    ...fit, boreDiameter: 0.042, outerDiameter: 0.3, thickness: 0.026, kg: 5,
  });
  refusePart(sleeve(wide), /clearance/iu);
  assertPartDualDetail({ bar });
});
