import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fanHumanFacePolygons } from "./fanHumanFacePolygons";
import { prepareHumanFaceUnitTransfer } from "./prepareHumanFaceUnitTransfer";

/** A curved sheet of 7 x 7 vertices, 10 mm apart. */
const SIDE: number = 7;
const REST: number[] = [];
const POLYGONS: number[] = [];
for (let i: number = 0; i < SIDE; ++i)
  for (let j: number = 0; j < SIDE; ++j) {
    REST.push(0.01 * i, 0.01 * j, 0.004 * Math.sin(i) * Math.cos(j));
    if (i + 1 < SIDE && j + 1 < SIDE)
      POLYGONS.push(SIDE * i + j, SIDE * (i + 1) + j, SIDE * (i + 1) + j + 1, SIDE * i + j + 1);
  }
const SHEET: { polygons: Uint16Array; polygonStarts: Uint32Array } = {
  polygons: Uint16Array.from(POLYGONS),
  polygonStarts: Uint32Array.from({ length: POLYGONS.length / 4 + 1 }, (_, f: number): number => 4 * f),
};
const TRIANGLES: number[] = [...fanHumanFacePolygons(SHEET), ...fanHumanFacePolygons(SHEET, 1)];

/** The sheet bent and stretched into another form. */
const BENT: number[] = REST.map((x: number, k: number): number =>
  k % 3 === 2 ? 2 * x + 5 * REST[k - 2]! * REST[k - 2]! : x);

/** A pull of the sheet's middle that leaves its border at rest. */
const SHIFTS: Float64Array = new Float64Array(REST.length);
for (let i: number = 1; i + 1 < SIDE; ++i)
  for (let j: number = 1; j + 1 < SIDE; ++j)
    SHIFTS.set([0.001 * i, -0.002, 0.003 * Math.sin(i + j)], 3 * (SIDE * i + j));

function assertShifts(actual: ArrayLike<number>, expected: ArrayLike<number>): void {
  assert.equal(actual.length, expected.length);
  for (let k: number = 0; k < expected.length; ++k)
    assert.ok(Math.abs(actual[k]! - expected[k]!) <= 1e-9, `${k}: ${actual[k]} against ${expected[k]}`);
}

describe("prepareHumanFaceUnitTransfer", (): void => {
  test("an equal face takes the source's shifts", (): void => {
    assertShifts(prepareHumanFaceUnitTransfer(REST, REST, TRIANGLES)(SHIFTS), SHIFTS);
  });

  test("a face twice as large and elsewhere takes twice the shifts", (): void => {
    const large: number[] = REST.map((x: number): number => 2 * x + 0.3);
    assertShifts(
      prepareHumanFaceUnitTransfer(REST, large, TRIANGLES)(SHIFTS),
      SHIFTS.map((x: number): number => 2 * x),
    );
  });

  test("both faces mirrored take the mirrored shifts", (): void => {
    const flip = (x: number, k: number): number => (k % 3 === 2 ? -x : x);
    assertShifts(
      prepareHumanFaceUnitTransfer(REST.map(flip), BENT.map(flip), TRIANGLES)(SHIFTS.map(flip)),
      prepareHumanFaceUnitTransfer(REST, BENT, TRIANGLES)(SHIFTS).map(flip),
    );
  });

  test("a vertex the source holds stays held on a face of another form", (): void => {
    const out: Float64Array = prepareHumanFaceUnitTransfer(REST, BENT, TRIANGLES)(SHIFTS);
    let held: number = 0;
    for (let v: number = 0; v < REST.length; v += 3) {
      if (SHIFTS[v] !== 0 || SHIFTS[v + 1] !== 0 || SHIFTS[v + 2] !== 0) continue;
      ++held;
      assert.deepEqual([...out.subarray(v, v + 3)], [0, 0, 0]);
    }
    assert.equal(held, 4 * (SIDE - 1));
  });
});

describe("fanHumanFacePolygons", (): void => {
  test("the fans about the first two corners cut a quad along both diagonals", (): void => {
    const quad = { polygons: Uint16Array.of(4, 5, 6, 7), polygonStarts: Uint32Array.of(0, 4) };
    assert.deepEqual(fanHumanFacePolygons(quad), [4, 5, 6, 4, 6, 7]);
    assert.deepEqual(fanHumanFacePolygons(quad, 1), [5, 6, 7, 5, 7, 4]);
  });
});
