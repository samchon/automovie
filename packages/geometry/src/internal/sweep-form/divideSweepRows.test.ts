import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweep } from "@automovie/interface";

import { divideSweepRows } from "./divideSweepRows";
import { prepareSweep } from "./prepareSweep";

const square = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];

function rows(more: Partial<IAutoMovieSweep>, deviation: number = 1e-3): number[] {
  const prepared = prepareSweep({ sweep: {
    spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }], normal: { x: 1, y: 0, z: 0 } },
    stations: [{ at: 0, section: { type: "polygon", points: square } }],
    ...more,
  } });
  assert.ok(prepared.success);
  return divideSweepRows(prepared.value, deviation);
}

describe("divideSweepRows", () => {
  test("stands at the stated places alone where every wall is flat", () => {
    assert.deepEqual(rows({}), [0, 1]);
    assert.deepEqual(rows({ scale: [{ at: 0, value: 1 }, { at: 0.75, value: 2 }, { at: 1, value: 1 }] }), [0, 0.75, 1]);
  });

  test("divides a swelling and a twisted wall as finely as the deviation asks", () => {
    const swelling: Partial<IAutoMovieSweep> = {
      walls: "smooth", scale: [{ at: 0, value: 1 }, { at: 0.5, value: 2 }, { at: 1, value: 1 }],
    };
    const twisted: Partial<IAutoMovieSweep> = { stations: [
      { at: 0, section: { type: "polygon", points: square } },
      { at: 1, section: { type: "polygon", points: square }, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } },
    ] };
    for (const form of [swelling, twisted]) {
      const [coarse, fine]: [number, number] = [rows(form, 1e-2).length, rows(form, 1e-3).length];
      assert.ok(coarse > 3 && fine > coarse, `${coarse} and ${fine}`);
    }
  });
});
