import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeCello, AutoMovieArchetypePart } from "../../index";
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

function boundsOf(parts: readonly IAutoMovieModelPart[], piece: string): readonly number[] {
  const positions = meshOf(parts, piece);
  const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let axis = 0; axis < 3; ++axis) {
      const value = positions[i + axis]!;
      bounds[axis] = Math.min(bounds[axis]!, value);
      bounds[3 + axis] = Math.max(bounds[3 + axis]!, value);
    }
  }
  return bounds;
}

test("only a winding narrower than the bow stick needs a fit", () => {
  const { mass: kg, ...bowRef } = AutoMovieArchetypeCello.REFERENCE.bow;
  for (const [windingBore, depth] of [
    [0.96, 0.00018], [1, undefined], [1.04, undefined],
  ] as const) {
    const bow = AutoMovieArchetypeCello.part({
      ...bowRef,
      kind: "bow",
      kg,
      build: { windingBore },
    });
    const winding = bow.fits?.find(({ parts }) => parts.includes("winding"));
    assert.deepEqual(winding?.enabled, { operator: ">", left: 1, right: windingBore });
    const fixture = openPartFixture({ bow: AutoMovieArchetypePart.use(bow) });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "bow" },
          { type: "scene" },
        ),
      );
      const ids = (name: string) => scene.parts
        .filter((part) => part.name === name || part.id === name || part.id === `${name}:${name}` || part.id.startsWith(`["${name}:${name}",`))
        .map(({ id }) => id);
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
    } finally {
      fixture.close();
    }
  }
});

test("changing the cello neck leaves the body span intact in both details", () => {
  const { mass: kg, ...celloRef } = AutoMovieArchetypeCello.REFERENCE.cello;
  let ribs: readonly number[] | undefined;
  for (const neckLength of [0.28, 0.3]) {
    const cello = AutoMovieArchetypeCello.part({ kind: "cello", ...celloRef, kg, neckLength });
    const fixture = openPartFixture({
      low: AutoMovieArchetypePart.use(cello, { detail: "low" }),
      high: AutoMovieArchetypePart.use(cello, { detail: "high" }),
    });
    try {
      for (const id of ["low", "high"] as const) {
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id },
            { type: "scene" },
          ),
        );
        const plate = boundsOf(scene.parts, "back");
        assertNear(plate[4]! - plate[1]!, 0.755, `${id} bodyLength`);
        const neck = boundsOf(scene.parts, "neck");
        assertNear(neck[4]! - neck[1]!, neckLength, `${id} neck`);
        // The ribs are inset from the full-length plates and stay fixed as the neck changes.
        const body = boundsOf(scene.parts, "body");
        assert.ok(body[4]! > body[1]! && body[4]! - body[1]! < 0.755, `${id} inset ribs`);
        ribs ??= body;
        assert.deepEqual(body, ribs);
      }
    } finally {
      fixture.close();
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
