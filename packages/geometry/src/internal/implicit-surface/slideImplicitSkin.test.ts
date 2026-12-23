import assert from "node:assert/strict";
import { test } from "vitest";

import type { IImplicitSheet } from "./IImplicitSheet";
import { implicitOrientationStep } from "./implicitOrientationStep";
import { prepareImplicitSheet } from "./prepareImplicitSheet";
import { slideImplicitSkin } from "./slideImplicitSkin";

/** A square sheet of 10 mm cells in the plane z = 0, uneven inside a cell. */
const SIDE: number = 21;
const STEP: number = 0.01;
const positions: number[] = [];
const triangles: number[] = [];
for (let j: number = 0; j < SIDE; ++j)
  for (let i: number = 0; i < SIDE; ++i)
    positions.push(
      STEP * (i + 0.2 * Math.sin(3 * i + j)),
      STEP * (j + 0.2 * Math.sin(5 * j - i)),
      0,
    );
for (let j: number = 0; j + 1 < SIDE; ++j)
  for (let i: number = 0; i + 1 < SIDE; ++i) {
    const v: number = at(i, j);
    triangles.push(v, v + 1, v + SIDE, v + 1, v + SIDE + 1, v + SIDE);
  }
const own: number[] = positions.map((_, i: number): number => i);

function at(i: number, j: number): number {
  return j * SIDE + i;
}

test("mean value shares reproduce each inner point and leave the border alone", (): void => {
  const sheet: IImplicitSheet = prepareImplicitSheet(positions, triangles, own);
  for (let j: number = 0; j < SIDE; ++j)
    for (let i: number = 0; i < SIDE; ++i) {
      const v: number = at(i, j);
      const p: number = sheet.pointOf.get(v)!;
      if (i % (SIDE - 1) === 0 || j % (SIDE - 1) === 0) {
        assert.equal(sheet.rings[p]!.length, 0);
        continue;
      }
      assert.ok(sheet.shares[p]!.every((share: number): boolean => share > 0));
      for (let k: number = 0; k < 3; ++k) {
        const middle: number = sheet.rings[p]!.reduce(
          (sum: number, q: number, n: number): number =>
            sum + sheet.shares[p]![n]! * positions[3 * sheet.copies[q]![0]! + k]!,
          0,
        );
        assert.ok(Math.abs(middle - positions[3 * v + k]!) < 1e-12);
      }
    }
});

test("skin beside a push slides along the skin, fades and starts from nothing", (): void => {
  const sheet: IImplicitSheet = prepareImplicitSheet(positions, triangles, own);
  const middle: number = at(10, 10);
  const beside = (size: number): Map<number, readonly [number, number, number]> => {
    const pushes: Map<number, readonly [number, number, number]> = new Map([
      [middle, [size, 0, 0]],
    ]);
    slideImplicitSkin(sheet, positions, pushes, 0.02);
    return pushes;
  };
  const pushes: Map<number, readonly [number, number, number]> = beside(0.006);
  assert.deepEqual(pushes.get(middle), [0.006, 0, 0]);
  const near: number = pushes.get(at(11, 10))![0];
  const far: number = pushes.get(at(13, 10))?.[0] ?? 0;
  assert.ok(near > 1e-4 && near < 0.006, String(near));
  assert.ok(Math.abs(far) < 0.2 * near, String(far));
  for (const [v, shift] of pushes) {
    assert.ok(Math.abs(shift[2]) < 1e-15, "the slide stays in the sheet");
    const [i, j]: [number, number] = [v % SIDE, Math.floor(v / SIDE)];
    assert.ok(Math.abs(i - 10) <= 7 && Math.abs(j - 10) <= 7);
  }
  // A hundredth of the push slides its neighbour by far less than a hundredth.
  assert.ok(beside(0.00006).get(at(11, 10))![0] < near / 1000);
  assert.equal(beside(0).size, 1);
});

test("vertices at one place slide together", (): void => {
  // Cut the sheet along a column: its right side gets copies of the column.
  const split: number[] = [...positions];
  const weld: number[] = own.slice(0, SIDE * SIDE);
  const copyOf: Map<number, number> = new Map();
  for (let j: number = 0; j < SIDE; ++j) {
    const v: number = at(11, j);
    copyOf.set(v, split.length / 3);
    weld.push(v);
    split.push(split[3 * v]!, split[3 * v + 1]!, split[3 * v + 2]!);
  }
  const cut: number[] = [...triangles];
  for (let t: number = 0; t < cut.length; t += 3)
    if (cut.slice(t, t + 3).some((v: number): boolean => v % SIDE > 11))
      for (let k: number = t; k < t + 3; ++k) cut[k] = copyOf.get(cut[k]!) ?? cut[k]!;
  const pushes: Map<number, readonly [number, number, number]> = new Map([
    [at(10, 10), [0.006, 0, 0]],
  ]);
  slideImplicitSkin(prepareImplicitSheet(split, cut, weld), split, pushes, 0.02);
  const v: number = at(11, 10);
  assert.ok(pushes.has(v));
  assert.deepEqual(pushes.get(v), pushes.get(copyOf.get(v)!));
});

test("a face that would turn holds back its own patch alone", (): void => {
  const sheet: IImplicitSheet = prepareImplicitSheet(positions, triangles, own);
  // The first push passes its neighbour, the second is far away and short.
  const offsets: Map<number, number> = new Map([
    [at(4, 4), 3],
    [at(15, 15), 6],
  ]);
  const shifts: number[] = [0, 0, 0, 0.03, 0, 0, 0.002, 0, 0];
  implicitOrientationStep(
    positions,
    positions,
    Int32Array.from(triangles),
    offsets,
    shifts,
    sheet.copies,
  );
  assert.ok(shifts[3]! > 0 && shifts[3]! < STEP, String(shifts[3]));
  assert.equal(shifts[6], 0.002);
});
