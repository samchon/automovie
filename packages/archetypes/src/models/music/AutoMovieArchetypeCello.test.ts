import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeCello, AutoMovieArchetypePart } from "../../index";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";

function meshOf(parts: readonly IAutoMovieModelPart[], piece: string): readonly number[] | Float32Array {
  const found = parts.find(
    ({ id, name }) =>
      name === piece || id === piece || id === `${piece}:${piece}` || id.startsWith(`["${piece}:${piece}",`),
  );
  assert.ok(found !== undefined && found.geometry.type === "mesh", piece);
  return found.geometry.mesh.positions;
}

test("only a winding narrower than the bow stick needs a fit", () => {
  for (const [windingBore, depth] of [
    [0.96, 0.00018], [1, undefined], [1.04, undefined],
  ] as const) {
    const bow = AutoMovieArchetypeCello.create({
      ...AutoMovieArchetypeCello.REFERENCE.bow,
      kind: "bow",
      build: { windingBore },
    });
    const winding = bow.fits?.find(({ parts }) => parts.includes("winding"));
    assert.deepEqual(winding?.enabled, { operator: ">", left: 1, right: windingBore });
    const scene = requireArchetypeFixture(archetypeFamilyCompiler.model.product(bow, { type: "scene" }));
    const ids = (name: string) => scene.parts.filter((part) => part.name === name).map(({ id }) => id);
    const stick = ids("stick");
    assert.ok(stick.length > 0 && ids("winding").length > 0);
    const fit = (piece: string) => scene.fits?.find(({ parts }) =>
      parts.some((id) => stick.includes(id)) && parts.some((id) => ids(piece).includes(id)));
    const tip = fit("tipHead");
    assert.ok(tip && tip.depth !== undefined);
    assertNear(tip.depth, 0.0027, "tip fit independent of winding");
    const wrapped = fit("winding");
    if (depth === undefined) assert.equal(wrapped, undefined);
    else {
      assert.ok(wrapped && wrapped.depth !== undefined);
      assertNear(wrapped.depth, depth, "winding overlap");
    }
  }
});

test("changing the cello neck leaves the body span intact in both details", () => {
  let ribs: readonly number[] | undefined;
  for (const neckLength of [0.28, 0.3]) {
    const sizes = { kind: "cello", ...AutoMovieArchetypeCello.REFERENCE.cello, neckLength } as const;
    const { dimensions, extent } = assertArchetypeDetail(
      AutoMovieArchetypeCello.create({ ...sizes, detail: "low" }),
      AutoMovieArchetypeCello.create({ ...sizes, detail: "high" }),
    );
    assert.equal(dimensions.bodyLength, 0.755);
    for (const bounds of Object.values(extent("neck")))
      assertNear(bounds[4]! - bounds[1]!, neckLength, "neck");
    // The ribs are inset from the full-length plates and stay fixed as the neck changes.
    for (const bounds of Object.values(extent("body"))) {
      assert.ok(bounds[4]! > bounds[1]! && bounds[4]! - bounds[1]! < 0.755);
      ribs ??= bounds;
      assert.deepEqual(bounds, ribs);
    }
  }
});

test("the shaped neck is as long as stated while the pegs turn", () => {
  const cello = AutoMovieArchetypeCello.part({ kind: "cello", neckLength: 0.3 });
  assertPartDualDetail({ cello });
  assertPartDetail(cello, {
    ports: ["base"],
    state: { string2Peg: 90, string3Peg: -180 },
    label: "Cello",
  });
  const fixture = openPartFixture({ high: AutoMovieArchetypePart.use(cello, { detail: "high" }) });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "high" },
        { type: "scene" },
      ),
    );
    const values = Array.from(meshOf(scene.parts, "neck")).filter((_, i) => i % 3 === 1);
    assert.ok(Math.abs(Math.max(...values) - Math.min(...values) - 0.3) <= 1e-12);
  } finally {
    fixture.close();
  }
});

test("the bow's button keeps the size its author states throughout its turn", () => {
  const bow = AutoMovieArchetypeCello.part({
    kind: "bow",
    frogLength: 0.06,
    stickDiameter: 0.01,
    build: { screw: { length: 0.25, turn: 360 }, screwRadius: 0.45 },
  });
  assertPartDualDetail({ bow });
  for (const screwTurn of [-360, 90, 360]) {
    assertPartDetail(bow, {
      ports: ["base"],
      state: { screwTurn },
      label: `CelloBow ${screwTurn}`,
    });
  }
  const fixture = openPartFixture({ high: AutoMovieArchetypePart.use(bow, { detail: "high" }) });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "high" },
        { type: "scene" },
      ),
    );
    const points = meshOf(scene.parts, "screw");
    const y = Array.from(points).filter((_, i) => i % 3 === 1);
    const x = Array.from(points).filter((_, i) => i % 3 === 0);
    const low = Math.min(...y);
    // A quarter of the frog long, and 0.45 of the stick in radius.
    assert.ok(Math.abs(Math.max(...y) - low - 0.015) <= 1e-12);
    assert.ok(Math.abs(Math.max(...x) - 0.0045) <= 1e-12);
    // The fingers turn it by a waist between two rims.
    const waist = Math.max(...x.filter((_, i) => y[i]! - low > 0.004 && y[i]! - low < 0.012));
    assert.ok(waist > 0.003 && waist < 0.004, `waist ${waist}`);
  } finally {
    fixture.close();
  }
});
