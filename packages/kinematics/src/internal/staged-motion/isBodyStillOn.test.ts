import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStagedSampling } from "../../services/AutoMovieKinematicsStagedSampling";
import { lineCurve } from "../curve-writing/lineCurve";

test("stillness includes both endpoints of loose motion, parting, opening and joint changes", () => {
  const interval = { start: 1, end: 2 };
  const curves = [
    lineCurve("place", 0, 2, [0, 0, 0], [0, 0, 0]),
    lineCurve("attitude", 0, 2, [0, 0, 0, 1], [0, 0, 0, 1]),
    lineCurve("scalar", 1, 2, [0], [1]),
  ];
  const body = {
    placements: [{ type: "free" as const, interval: { start: 0, end: 2 }, place: 0, attitude: 1 }],
    loose: [], coordinates: new Int32Array(),
  };
  for (const changed of [
    { ...body, coordinates: Int32Array.of(2) },
    { ...body, opened: [{ coupling: 0, second: 1 }] },
    { ...body, parted: [{ interval, link: 0, place: 0, attitude: 1 }] },
    { ...body, loose: [{
      interval, part: 0, link: -1, step: 1, points: 1, places: new Float32Array(6),
      speeds: new Float32Array(6), error: 0, depth: null,
    }] },
  ]) {
    const still = (end: number) => AutoMovieKinematicsStagedSampling.isBodyStillOn({ curves }, changed, 0, end);
    assert.equal(still(0.5), true);
    assert.equal(still(1), false);
    assert.equal(still(0.5), true);
  }
});

for (const count of [16, 32])
  test(`stillness compares adjacent placements over ${count} intervals`, () => {
    const origin = [0, 0, 0];
    const up = [0, 0, 0, 1];
    const read = (x: number, rotation: number[]) => {
      const curves = [
        lineCurve("place", 0, 1, origin, origin),
        lineCurve("attitude", 0, 1, up, up),
        lineCurve("place", 1, 2, [x, 0, 0], [x, 0, 0]),
        lineCurve("attitude", 1, 2, rotation, rotation),
      ];
      let reads = 0;
      const placements = Array.from({ length: count }, (_, i) => ({
        get interval() { ++reads; return { start: i, end: i + 1 }; },
        type: "free" as const, place: i ? 2 : 0, attitude: i ? 3 : 1,
      }));
      const still = AutoMovieKinematicsStagedSampling.isBodyStillOn(
        { curves }, { placements, loose: [], coordinates: new Int32Array() }, 0, 1.5,
      );
      return { still, reads };
    };
    const results = [read(1, up), read(0, [1, 0, 0, 0]), read(0, [0, 0, 0, -1]), read(0, up)];
    assert.deepEqual(results.map(({ still }) => still), [false, false, true, true]);
    for (const { reads } of results) assert.ok(reads <= 4 + Math.ceil(Math.log2(count)), String(reads));
  });
