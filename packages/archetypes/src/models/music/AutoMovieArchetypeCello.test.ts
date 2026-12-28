import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCello } from "./AutoMovieArchetypeCello";

function meshOf(parts: readonly IAutoMovieModelPart[], piece: string): readonly number[] | Float32Array {
  const found = parts.find(
    ({ id, name }) =>
      name === piece || id === piece || id === `${piece}:${piece}` || id.startsWith(`["${piece}:${piece}",`),
  );
  assert.ok(found !== undefined && found.geometry.type === "mesh", piece);
  return found.geometry.mesh.positions;
}

test("the shaped neck is as long as stated while the pegs turn", () => {
  const cello = AutoMovieArchetypeCello.part({ kind: "cello", neckLength: 0.3 });
  assertPartDualDetail({ cello });
  assertPartDetail(cello, {
    ports: ["base"],
    state: { string2Peg: 90, string3Peg: -180 },
    label: "Cello",
  });
  const fixture = openPartFixture({ high: A.use(cello, { detail: "high" }) });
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
  const fixture = openPartFixture({ high: A.use(bow, { detail: "high" }) });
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
