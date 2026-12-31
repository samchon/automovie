import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySheetMeshOperations } from "../../index";
import type { ISheetForm } from "./ISheetForm";

const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const panel: ISheetForm = {
  origin: zero,
  along: { x: 1, y: 0, z: 0 },
  across: { x: 0, y: 0, z: 1 },
  area: 12,
  thickness: 0.001,
  outline: [zero, { ...zero, x: 3 }, { x: 3, y: 0, z: 4 }, { ...zero, z: 4 }],
};

test("folding a strip changes its span while rotating or translating the fold preserves it", () => {
  // Each pair advances two metres up and returns to its original X.
  // The last corner of the last panel is farthest from the first.
  for (const count of [4, 8, 16]) {
    const forms: ISheetForm[] = Array.from({ length: count }, (_, i) => ({
      ...panel,
      origin: { x: i % 2, y: i, z: 0 },
      along: { x: (i % 2 ? -1 : 1) * Math.SQRT1_2, y: Math.SQRT1_2, z: 0 },
      area: 4 * Math.SQRT2,
      outline: [zero, { ...zero, x: Math.SQRT2 }, { x: Math.SQRT2, y: 0, z: 4 }, { ...zero, z: 4 }],
    }));
    const turn = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 =>
      ({ x: (3 * x + 4 * y) / 5, y: z, z: (4 * x - 3 * y) / 5 });
    const rotated = forms.map((form) => ({
      ...form, along: turn(form.along), across: turn(form.across), origin: turn(form.origin),
    }));
    const shifted = forms.map((form) => ({
      ...form, origin: { ...form.origin, z: 1e30 },
    }));
    const flat = forms.map((form, i) => ({
      ...form, origin: { ...zero, x: i * Math.SQRT2 }, along: panel.along,
    }));
    const bound: number = Math.sqrt(count * count + 16);
    for (const placed of [forms, rotated, shifted]) {
      const span: number = AutoMovieGeometrySheetMeshOperations.sheetSpan(placed);
      assert.ok(span <= bound && bound - span < 1e-12);
    }
    const length: number = Math.sqrt(2 * count * count + 16);
    const straight: number = AutoMovieGeometrySheetMeshOperations.sheetSpan(flat);
    assert.ok(straight <= length && length - straight < 1e-12);
  }
});

test("empty or coincident corners give no span and the first nonempty corner fixes the witness", () => {
  const empty: ISheetForm = { ...panel, outline: [], area: 0 };
  const point: ISheetForm = { ...empty, outline: [zero] };
  for (const forms of [[], [empty], [point, point], [{ ...point, outline: [zero, zero] }]])
    assert.equal(AutoMovieGeometrySheetMeshOperations.sheetSpan(forms), 0);
  const span: number = AutoMovieGeometrySheetMeshOperations.sheetSpan([empty, panel]);
  assert.ok(span <= 5 && span > 5 - 1e-13);
  const x: number = Number.MAX_VALUE;
  assert.equal(AutoMovieGeometrySheetMeshOperations.sheetSpan([
    { ...point, origin: { ...zero, x } }, { ...point, origin: { ...zero, x: -x } },
  ]), x);
});

test("a sheet span reads each outline coordinate once at either panel count", () => {
  for (const count of [8, 16]) {
    let reads: number = 0;
    const forms: ISheetForm[] = Array.from({ length: count }, (_, i) => ({
      ...panel, origin: { ...zero, x: 3 * i },
      outline: panel.outline.map(({ x, z }) => ({
        get x() { ++reads; return x; }, y: 0, get z() { ++reads; return z; },
      })),
    }));
    const budget: number = 2 * count * panel.outline.length;
    const span: number = AutoMovieGeometrySheetMeshOperations.sheetSpan(forms);
    assert.ok(reads <= budget);
    reads = 0;
    let diameter: number = 0;
    for (const a of forms)
      for (const b of forms)
        for (const p of a.outline)
          for (const q of b.outline) {
            const dx: number = a.origin.x + p.x - b.origin.x - q.x;
            const dz: number = p.z - q.z;
            diameter = Math.max(diameter, Math.sqrt(dx * dx + dz * dz));
          }
    assert.ok(reads > budget);
    assert.ok(span <= diameter && diameter - span < 1e-12);
  }
});
