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
  return divideSweepRows(prepared.value, deviation).map(({ at }) => at);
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
      }, 0.001).map(({ at }) => at);
    }
    assert.deepEqual(arc(0.002), [0, 0.2, 0.4, 0.6, 0.8, 1]);
    const large = arc(1);
    assert.equal(large.length - 1, 18);
    for (let i = 1; i < large.length; ++i)
      assert.ok(1 - Math.cos((large[i]! - large[i - 1]!) * Math.PI / 4) <= 0.001);
  });

  test("a wall that doubles back at both quarters is divided at the reversals without tracing a circle", () => {
    for (const folded of [false, true]) {
      const read: number[] = [];
      const marks = divideSweepRows({
        round: true, marks: [0, 1],
        place: (at) => {
          read.push(at);
          // Along one line, go from 0 to 2, back to -1 and then to 0.
          const x = !folded ? at : at <= 0.25 ? 8 * at : at <= 0.75 ? 3.5 - 6 * at : 4 * at - 4;
          const origin = { x, y: 0, z: 0 };
          return {
            frame: { origin, normal: { x: 1, y: 0, z: 0 }, x: { x: 0, y: 1, z: 0 }, y: { x: 0, y: 0, z: 1 } },
            loops: [[{ x: 0, y: 0 }]],
            lift: () => origin,
          };
        },
      }, 0.001).map(({ at }) => at);
      assert.deepEqual(marks, folded ? [0, 0.25, 0.5, 0.75, 1] : [0, 1]);
      // Two endpoints, the middle, and two quarters on each interval of the binary tree.
      assert.ok(read.length <= 3 + 2 * (folded ? 7 : 1));
      assert.equal(new Set(read).size, read.length);
      // Reading three probes on each interval anew takes more.
      if (folded) assert.ok(read.length < 2 + 3 * 7);
    }
  });

  /** Draw one line of a wall that slides along X over a millimetre of height. */
  function slide(wall: (t: number) => number, deviation: number): { readonly places: number[]; readonly drawn: number[] } {
    const told = divideSweepRows({
      round: false, marks: [0, 1],
      place: (at) => {
        const origin = { x: wall(at), y: at / 1000, z: 0 };
        return {
          frame: { origin, normal: { x: 0, y: 1, z: 0 }, x: { x: 1, y: 0, z: 0 }, y: { x: 0, y: 0, z: 1 } },
          loops: [[{ x: 0, y: 0 }]],
          lift: () => origin,
        };
      },
    }, deviation);
    return { places: told.map(({ at }) => at), drawn: told.map(({ loops }) => loops[0]![0]!.x) };
  }

  test("draws a wall that runs back past both of its ends to its full reach", () => {
    // x = 0.3 (10t³ - 15t⁴ + 6t⁵) - 0.2t has the slope 9 t²(1 - t)² - 0.2, which vanishes where
    // t (1 - t) = sqrt(0.2) / 3. The wall first runs back by 23 mm and later passes its end by as
    // much, while its middle and quarters stay within a millimetre of the endless line through
    // both ends.
    const wall = (t: number): number => 0.3 * t * t * t * (10 - 15 * t + 6 * t * t) - 0.2 * t;
    const turn: number = (1 - Math.sqrt(1 - (4 * Math.sqrt(0.2)) / 3)) / 2;
    const deviation: number = 1e-3;
    const { places, drawn } = slide(wall, deviation);
    assert.ok(wall(turn) < -0.022);
    assert.ok(Math.abs(Math.min(...drawn) - wall(turn)) <= deviation);
    assert.ok(Math.abs(Math.max(...drawn) - wall(1 - turn)) <= deviation);
    // The first turn lies between 1/8 and 1/4. Neither endpoint reaches it
    // within a millimetre, but their midpoint does. The other turn mirrors it.
    assert.ok(wall(1 / 8) - wall(turn) > deviation);
    assert.ok(wall(1 / 4) - wall(turn) > deviation);
    assert.ok(wall(3 / 16) - wall(turn) <= deviation);
    assert.deepEqual(places, [0, 1 / 8, 3 / 16, 1 / 4, 1 / 2, 3 / 4, 13 / 16, 7 / 8, 1]);
  });

  test("draws a wall that runs back only between its end and its first quarter", () => {
    // x = c t (t - 1/4) (20 - 16t) / 3 is 0 at both 0 and 1/4, c/2 at the middle and c at both
    // 3/4 and 1, so every probe lies on the chord. Its slope vanishes where t (1 - t) = 5/48.
    const turn: number = (1 - Math.sqrt(7 / 12)) / 2;
    const deviation: number = 1e-3;
    for (const c of [0.3, -0.3]) {
      const wall = (t: number): number => (c * t * (t - 0.25) * (20 - 16 * t)) / 3;
      const { places, drawn } = slide(wall, deviation);
      const reach: readonly number[] = [wall(turn), wall(1 - turn)];
      assert.ok(Math.abs(wall(turn)) > 0.028);
      assert.ok(Math.abs(Math.min(...drawn) - Math.min(...reach)) <= deviation);
      assert.ok(Math.abs(Math.max(...drawn) - Math.max(...reach)) <= deviation);
      // Both ends of the first quarter are at zero. Its midpoint reaches
      // the turn within a millimetre, as does the reflected midpoint at the other end.
      assert.ok(Math.abs(wall(1 / 8) - wall(turn)) <= deviation);
      assert.deepEqual(places, [0, 1 / 8, 1 / 4, 1 / 2, 3 / 4, 7 / 8, 1]);
    }
    // A wall whose slope never turns back stands on its two ends alone.
    assert.deepEqual(slide((t) => 0.3 * t, deviation).places, [0, 1]);
  });

  test("draws a wall that first advances and then passes its start between probes", () => {
    // Both roots after the start lie between the first quarter and the middle.
    // At 3/8 the wall is 2.109375 mm behind its start, though all probes are ahead.
    const wall = (t: number): number => t * (t - 0.3) * (t - 0.45);
    const deviation: number = 1e-3;
    for (const path of [wall, (t: number): number => wall(1 - t)]) {
      const { drawn } = slide(path, deviation);
      assert.ok(Math.min(...drawn) <= -0.002109375 + deviation);
      assert.equal(Math.max(...drawn), wall(1));
    }
  });

  test("reads each place once and tells every ring as it was read", () => {
    const swelling = prepareSweep({ sweep: {
      spine: {
        points: Array.from({ length: 9 }, (_, k) => ({ x: Math.cos(k * Math.PI / 8), y: Math.sin(k * Math.PI / 8), z: 0 })),
        normal: { x: 0, y: 0, z: 1 },
      },
      stations: [{ at: 0, section: { type: "polygon", points: square.map(({ x, y }) => ({ x: x / 10, y: y / 10 })) } }],
      walls: "smooth", scale: [{ at: 0, value: 1 }, { at: 0.37, value: 2 }, { at: 1, value: 1 }],
    } });
    assert.ok(swelling.success);
    const { round, marks, place } = swelling.value;
    const read: Map<number, number> = new Map();
    const told = divideSweepRows({ round, marks, place: (at) => {
      read.set(at, (read.get(at) ?? 0) + 1);
      return place(at);
    } }, 1e-3);
    assert.ok(told.length > marks.length);
    for (const [at, times] of read) assert.equal(times, 1, `${at}`);
    for (const { at, place: { frame, loops }, loops: points } of told) {
      assert.ok(read.has(at));
      const again = place(at);
      assert.deepEqual([frame, loops], [again.frame, again.loops]);
      assert.deepEqual(points, again.loops.map((loop) => loop.map(again.lift)));
    }
    for (const mark of marks) assert.ok(told.some(({ at }) => at === mark));
  });

  test("keeps the four explicit corners and the two marks of a straight 2 mm square", () => {
    const prepared = prepareSweep({ sweep: {
      spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }], normal: { x: 1, y: 0, z: 0 } },
      stations: [{ at: 0, section: { type: "polygon", points: square.map(({ x, y }) => ({ x: x / 1000, y: y / 1000 })) } }],
    } });
    assert.ok(prepared.success);
    assert.equal(prepared.value.place(0).loops[0]!.length, 4);
    assert.deepEqual(divideSweepRows(prepared.value, 0.001).map(({ at }) => at), [0, 1]);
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
