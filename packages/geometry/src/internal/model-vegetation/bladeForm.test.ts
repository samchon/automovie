import type { IAutoMovieModelShapeBlade } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { modelForms } from "../model-form/modelForms";
import { bladeForm } from "./bladeForm";

const petal: IAutoMovieModelShapeBlade = { type: "blade", length: 1, rows: 1, bend: 90,
  widths: [{ at: 0, width: 0.1 }, { at: 1, width: 0.1 }] };

test("a quarter-turn midrib keeps its arc length", (): void => {
  const { geometry, oneSided } = bladeForm(petal);
  assert.ok(geometry.type === "mesh");
  const tip = geometry.mesh.positions.slice(-3);
  assert.ok(Math.abs(tip[1]! - 2 / Math.PI) < 1e-14);
  assert.ok(Math.abs(tip[2]! + 2 / Math.PI) < 1e-14);
  assert.equal(oneSided, 0.1);
});

test("a recessed petal has two shoulders, a lowered midrib and one point at the tip", () => {
  for (const width of [0.125, 0.5, 0.75]) {
    const form = bladeForm({
      ...petal, bend: 0, widths: [{ at: 0, width: 2 }, { at: 1, width: 0 }],
      fuller: { width, depth: 0.25 },
    });
    assert.equal(form.volume, 0);
    assert.equal(form.solid, undefined);
    assert.ok(form.geometry.type === "mesh");
    const mesh = form.geometry.mesh;
    assert.equal(mesh.indices!.length, 12);
    const positions = Array.from(mesh.positions, (value) => value === 0 ? 0 : value);
    assert.deepEqual(positions, [
      -1, 0, 0, -width, 0, 0, 0, 0, -0.25, width, 0, 0, 1, 0, 0, 0, 1, 0,
    ]);
  }
  const invalid = modelForms({
    shape: { ...petal, fuller: { width: 1, depth: -1 } }, physical: false,
  });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map(({ segments }) => segments), [["fuller", "width"], ["fuller", "depth"]]);
});

test("zero area, missing rows and too many of them refuse before emission", (): void => {
  assert.throws(() => bladeForm({ ...petal, widths: [{ at: 0, width: 0 }, { at: 1, width: 0 }] }));
  assert.throws(() => bladeForm({ ...petal, rows: 0 }));
  assert.throws(() => bladeForm({ ...petal, crossed: true, rows: 1_200_000_000 }), /vertex count/);
});

test("crossed blades retain off-grid corners, share each on-grid row once and count their area once", (): void => {
  const { geometry, oneSided } = bladeForm({ ...petal, rows: 2, crossed: true,
    widths: [{ at: 0, width: 0 }, { at: 0.25, width: 0.1 }, { at: 0.5, width: 0.2 }, { at: 1, width: 0 }] });
  assert.ok(geometry.type === "mesh");
  assert.equal(geometry.mesh.positions.length, 2 * 6 * 3);
  assert.equal(geometry.mesh.indices!.length, 2 * 4 * 3);
  assert.ok(Math.abs(oneSided! - (0.0125 + 0.0375 + 0.05)) < 1e-15);
});

test("hoists blade twist and emits crossed copy from copy 0 without recomputing rows", (): void => {
  let twistReads: number = 0;
  const shape: IAutoMovieModelShapeBlade = {
    type: "blade",
    length: 1.2,
    rows: 8,
    bend: 60,
    cup: 1.5,
    crossed: true,
    get twist(): number {
      ++twistReads;
      return 45;
    },
    widths: [{ at: 0, width: 0.05 }, { at: 0.5, width: 0.2 }, { at: 1, width: 0 }],
  };
  const { geometry } = bladeForm(shape);
  assert.ok(geometry.type === "mesh");
  const { positions, uvs, indices } = geometry.mesh;
  const halfVerts: number = positions.length / 6;
  // Copy 1 is copy 0 rotated 90 degrees around Y: (z, y, -x), with identical UVs and shifted indices.
  for (let v: number = 0; v < halfVerts; ++v) {
    const a: number = 3 * v;
    const b: number = 3 * (halfVerts + v);
    assert.ok(Math.abs(positions[b]! - positions[a + 2]!) < 1e-14);
    assert.ok(Math.abs(positions[b + 1]! - positions[a + 1]!) < 1e-14);
    assert.ok(Math.abs(positions[b + 2]! + positions[a]!) < 1e-14);
    assert.equal(uvs![2 * (halfVerts + v)], uvs![2 * v]);
    assert.equal(uvs![2 * (halfVerts + v) + 1], uvs![2 * v + 1]);
  }
  const halfIndices: number = indices!.length / 2;
  for (let i: number = 0; i < halfIndices; ++i)
    assert.equal(indices![halfIndices + i], indices![i]! + halfVerts);
  assert.ok(twistReads <= 1, `expected twist read once, got ${twistReads}`);
});
