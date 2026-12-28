import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelForm } from "./IModelForm";
import { loftForms } from "./loftForms";

type Row = [number, number, number][];

function wall(outer: Row[], inner: Row[], closed: boolean = false, told?: string[]): IModelForm[] {
  const points = (row: Row): IAutoMovieVector3[] => row.map(([x, y, z]) => ({ x, y, z }));
  const reasons: string[] = told ?? [];
  const forms = loftForms({ type: "loft", closed, outer: outer.map(points), inner: inner.map(points) },
    (field, reason) => reasons.push(`${field}: ${reason}`));
  if (!told) assert.deepEqual(reasons, []);
  return forms;
}

function volume(forms: readonly IModelForm[]): number {
  return forms.reduce((sum: number, form: IModelForm): number => sum + form.volume, 0);
}

/** How many cells hold a point strictly inside. */
function holders(forms: readonly IModelForm[], p: IAutoMovieVector3): number {
  return forms.filter(({ cell }) => cell!.hull.faces.every(({ normal, offset }) =>
    normal.x * p.x + normal.y * p.y + normal.z * p.z < offset)).length;
}

/** A plate over the unit square whose outer face has one raised corner. */
const RAISED: Row[] = [[[0, 1, 0], [1, 1, 0]], [[0, 1, 1], [1, 1.5, 1]]];
const LEVEL: Row[] = [[[0, 0, 0], [1, 0, 0]], [[0, 0, 1], [1, 0, 1]]];

test("a flat wall patch stays one cell", (): void => {
  const forms = wall([[[0, 1, 0], [1, 1, 0]], [[0, 1, 1], [1, 1, 1]]], LEVEL);
  assert.equal(forms.length, 1);
  assert.ok(Math.abs(forms[0]!.volume - 1) < 1e-12);
});

test("a patch with a warped outer face fills the space under its two triangles", (): void => {
  const forms = wall(RAISED, LEVEL);
  // The unit cube and, over each half of the square, a pyramid 0.5 high at one corner.
  assert.ok(Math.abs(volume(forms) - (1 + 2 * (0.5 * 0.5 / 3))) < 1e-12);
  // Its side quads are upright and flat, so each half stays one cell.
  assert.equal(forms.length, 2);
});

test("cells of a wall warped on every side meet without overlap or gap", (): void => {
  const outer: Row[] = [
    [[-0.1, 1, 0], [1, 1.1, 0.1], [2.1, 0.9, 0]],
    [[0, 1.2, 1], [1.1, 1, 1.1], [2, 1.2, 0.9]],
    [[0.1, 1, 2.1], [0.9, 1.1, 2], [2.1, 1, 2]],
  ];
  const inner: Row[] = [
    [[0, 0, 0.1], [1.1, 0.1, 0], [2, 0, 0.1]],
    [[0.1, 0.1, 1.1], [1, 0, 0.9], [2.1, 0.1, 1]],
    [[0, 0, 2], [1.1, 0.1, 2.1], [2, 0, 2.1]],
  ];
  const forms = wall(outer, inner);
  // Points on a lattice off every face lie in exactly one cell of the interior.
  for (let i: number = 0; i < 9; ++i) for (let j: number = 0; j < 9; ++j) for (let k: number = 0; k < 5; ++k)
    assert.equal(holders(forms, { x: 0.213 + i * 0.1931, y: 0.223 + k * 0.1327, z: 0.217 + j * 0.1913 }), 1);
});

test("a pinched wall takes the diagonal that keeps it open, on either side", (): void => {
  // A hull's side runs from a stem 1 mm thick to a full section, its inner lower edge raised.
  // Along one diagonal of the quad the inner face would pass through the outer one.
  const side = (sign: number): [Row[], Row[]] => {
    const at = (z: number, half: number, scale: number, rise: number): Row =>
      [[sign * 0.94 * half * scale, 0.3, z], [sign * half * scale, 0.24 + rise, z]];
    return [[at(0, 0.008, 1, 0), at(0.55, 0.23, 1, 0)], [at(0, 0.008, 0.93, 0.02), at(0.55, 0.23, 0.93, 0.02)]];
  };
  const [outer, inner] = side(1);
  const [left, within] = side(-1);
  const turned = (rows: Row[]): Row[] => rows.map((row) => [...row].reverse());
  const right: number = volume(wall(outer, inner));
  assert.ok(right > 0);
  assert.ok(Math.abs(volume(wall(turned(left), turned(within))) - right) < 1e-15);
});

test("a closed wall's last patch joins the first", (): void => {
  const ring = (radius: number, y: number, turn: number): Row => [0, 1, 2, 3].map(
    (i: number): [number, number, number] => {
      const angle: number = (i * Math.PI) / 2 + turn;
      return [radius * Math.cos(angle), y, radius * Math.sin(angle)];
    });
  const forms = wall([ring(2, 0, 0), ring(2, 1, 0.2)], [ring(1, 0, 0), ring(1, 1, 0.2)], true);
  // Square rings turned about their axis: mid-height points of the wall's middle lie in one cell.
  for (let i: number = 0; i < 24; ++i) {
    const angle: number = (i * Math.PI) / 12 + 0.041;
    const corner: number = ((angle - 0.1) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2) - Math.PI / 4;
    const radius: number = (1.5 * Math.SQRT1_2) / Math.cos(corner);
    assert.equal(holders(forms, { x: radius * Math.cos(angle), y: 0.483, z: radius * Math.sin(angle) }), 1);
  }
});

test("a wall that passes through itself is left out and named", (): void => {
  // One inner corner stands above the outer face.
  const crossed: Row[] = [[[0, 0, 0], [1, 0, 0]], [[0, 0, 1], [1, 2, 1]]];
  const told: string[] = [];
  assert.deepEqual(wall(RAISED, crossed, false, told), []);
  assert.deepEqual(told, ["outer: The wall passes through itself at section 1, corner 0"]);
});

test("implicit radial loft sections resolve shared corner count once instead of per row", (): void => {
  let radiusReads: number = 0;
  const sections = Array.from({ length: 12 }, (_, i) => ({
    y: i * 0.2,
    get radius(): number {
      ++radiusReads;
      return 0.5 + 0.02 * i;
    },
  }));
  const forms = loftForms({ type: "loft", outer: sections }, () => {});
  assert.equal(forms.length, 11);
  // Old O(N^2) loftCorners called roundSegments on all 12 rows for each of 12 rows (>150 reads).
  assert.ok(radiusReads <= 40, `12 implicit radial loft sections read radius ${radiusReads} times`);
});
