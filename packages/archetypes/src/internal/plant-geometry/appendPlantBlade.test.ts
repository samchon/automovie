import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPlantBlade } from "./IPlantBlade";
import type { IPlantSheet } from "./IPlantSheet";
import { appendPlantBlade } from "./appendPlantBlade";

const FLAT: IPlantBlade = {
  base: { x: 0.1, y: 0.2, z: -0.3 },
  direction: { x: 0.6, y: 0.8, z: 0 },
  normal: { x: -0.8, y: 0.6, z: 0 },
  length: 0.3,
  halfWidth: 0.02,
  shape: 0.6,
  flare: 0.4,
  bend: 0,
  fold: 0,
  twist: 0,
  rows: 12,
  columns: 2,
  tint: [1, 0.9, 0.8],
};

function build(...blades: IPlantBlade[]): IPlantSheet {
  const sheet: IPlantSheet = { positions: [], normals: [], uvs: [], colors: [], indices: [] };
  for (const blade of blades) appendPlantBlade(sheet, blade);
  return sheet;
}

function at(flat: readonly number[], vertex: number): IAutoMovieVector3 {
  return { x: flat[3 * vertex]!, y: flat[3 * vertex + 1]!, z: flat[3 * vertex + 2]! };
}

/** The midrib's vertices from foot to tip, the middle of three columns. */
function midrib(sheet: IPlantSheet, { rows }: IPlantBlade): IAutoMovieVector3[] {
  return Array.from({ length: rows + 1 }, (_, j) => at(sheet.positions, 3 * j + 1));
}

const near = (a: number, b: number, within: number = 1e-12): boolean => Math.abs(a - b) <= within;

test("keeps the midrib's arc length and turns its tip by the bend", () => {
  for (const bend of [-Math.PI, -1, 0, 1e-9, 0.4, 1.5, Math.PI]) {
    const blade: IPlantBlade = { ...FLAT, bend };
    const points = midrib(build(blade), blade);
    const step: number = bend / blade.rows;
    // Equal chords of one arc: 2 r sin(step / 2) with r = length / bend.
    const chord: number =
      (blade.length / blade.rows) * (step === 0 ? 1 : Math.sin(step / 2) / (step / 2));
    for (let j = 1; j < points.length; ++j) {
      const edge = AutoMovieCoreVector3.subtract(points[j]!, points[j - 1]!);
      assert.ok(near(AutoMovieCoreVector3.length(edge), chord, 1e-9), `${bend}`);
      // A chord points along the tangent at its middle.
      const angle: number = step * (j - 0.5);
      assert.ok(near(AutoMovieCoreVector3.dot(edge, FLAT.direction), chord * Math.cos(angle), 1e-9));
      assert.ok(near(AutoMovieCoreVector3.dot(edge, FLAT.normal), -chord * Math.sin(angle), 1e-9));
    }
  }
});

test("draws a plain blade flat, facing its normal", () => {
  const sheet = build(FLAT);
  for (let k = 0; k < sheet.normals.length / 3; ++k) {
    const normal = at(sheet.normals, k);
    assert.ok(near(AutoMovieCoreVector3.dot(normal, FLAT.normal), 1), JSON.stringify(normal));
    const from = AutoMovieCoreVector3.subtract(at(sheet.positions, k), FLAT.base);
    assert.ok(near(AutoMovieCoreVector3.dot(from, FLAT.normal), 0));
  }
});

test("shades the halves of a folded blade apart with unit normals", () => {
  const sheet = build({ ...FLAT, fold: 0.5, bend: 0.8, twist: 0.6, columns: 2 });
  for (let k = 0; k < sheet.normals.length / 3; ++k)
    assert.ok(near(AutoMovieCoreVector3.length(at(sheet.normals, k)), 1));
  const side: IAutoMovieVector3 = AutoMovieCoreVector3.cross(FLAT.direction, FLAT.normal);
  const row = 3 * 6;
  assert.ok(AutoMovieCoreVector3.dot(at(sheet.normals, row), side) > 0.1);
  assert.ok(AutoMovieCoreVector3.dot(at(sheet.normals, row + 2), side) < -0.1);
});

test("keeps every triangle open and its texture from foot to tip, for each blade of a sheet", () => {
  const sheet = build(FLAT, { ...FLAT, bend: 2, fold: 0.3, twist: 1, rows: 5, columns: 4 });
  assert.equal(sheet.positions.length / 3, 13 * 3 + 6 * 5);
  assert.equal(sheet.indices.length / 3, 2 * (12 * 2 + 5 * 4));
  assert.ok(sheet.indices.every((index) => index >= 0 && index < sheet.positions.length / 3));
  for (let k = 0; k < sheet.indices.length; k += 3) {
    const [a, b, c] = [0, 1, 2].map((n) => at(sheet.positions, sheet.indices[k + n]!));
    const area = AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.cross(
        AutoMovieCoreVector3.subtract(b!, a!),
        AutoMovieCoreVector3.subtract(c!, a!),
      ),
    );
    assert.ok(area > 1e-9);
  }
  assert.deepEqual(sheet.uvs.slice(0, 6), [0, 0, 0.5, 0, 1, 0]);
  assert.deepEqual(sheet.uvs.slice(72, 78), [0, 1, 0.5, 1, 1, 1]);
  assert.deepEqual(sheet.colors.slice(0, 3), [1, 0.9, 0.8]);
});
