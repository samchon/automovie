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

  test("a quarter circle uses five axial steps at 2 mm and more when the chord misses by a millimetre", () => {
    function arc(radius: number): number[] {
      return divideSweepRows({
        round: true, marks: [0, 1],
        place: (at) => {
          const angle = at * Math.PI / 2;
          const x = Math.cos(angle), y = Math.sin(angle);
          const origin = { x: x * radius, y: y * radius, z: 0 };
          return {
            frame: { origin, normal: { x: -y, y: x, z: 0 }, x: { x, y, z: 0 }, y: { x: 0, y: 0, z: -1 } },
            loops: [[{ x: 0, y: 0 }]],
            lift: () => origin,
          };
        },
      }, 0.001);
    }
    assert.deepEqual(arc(0.002), [0, 0.2, 0.4, 0.6, 0.8, 1]);
    const large = arc(1);
    assert.equal(large.length - 1, 18);
    for (let i = 1; i < large.length; ++i)
      assert.ok(1 - Math.cos((large[i]! - large[i - 1]!) * Math.PI / 4) <= 0.001);
  });

  test("a wall that doubles back at both quarters is divided at the reversals without tracing a circle", () => {
    for (const folded of [false, true]) {
      let reads = 0;
      const marks = divideSweepRows({
        round: true, marks: [0, 1],
        place: (at) => {
          ++reads;
          // Along one line, go from 0 to 2, back to -1 and then to 0.
          const x = !folded ? at : at <= 0.25 ? 8 * at : at <= 0.75 ? 3.5 - 6 * at : 4 * at - 4;
          const origin = { x, y: 0, z: 0 };
          return {
            frame: { origin, normal: { x: 1, y: 0, z: 0 }, x: { x: 0, y: 1, z: 0 }, y: { x: 0, y: 0, z: 1 } },
            loops: [[{ x: 0, y: 0 }]],
            lift: () => origin,
          };
        },
      }, 0.001);
      assert.deepEqual(marks, folded ? [0, 0.25, 0.5, 0.75, 1] : [0, 1]);
      // Two endpoints and three probes on each interval of the binary tree.
      assert.ok(reads <= 2 + 3 * (folded ? 7 : 1));
    }
  });

  test("keeps the four explicit corners and the two marks of a straight 2 mm square", () => {
    const prepared = prepareSweep({ sweep: {
      spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }], normal: { x: 1, y: 0, z: 0 } },
      stations: [{ at: 0, section: { type: "polygon", points: square.map(({ x, y }) => ({ x: x / 1000, y: y / 1000 })) } }],
    } });
    assert.ok(prepared.success);
    assert.equal(prepared.value.place(0).loops[0]!.length, 4);
    assert.deepEqual(divideSweepRows(prepared.value, 0.001), [0, 1]);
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
