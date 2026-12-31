import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cutLength } from "./cutLength";
import { prepareCutStation } from "./prepareCutStation";

/** Chords of 3, 4, 0 and 10 m. */
const LINE: readonly IAutoMovieVector2[] = [
  { x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 4 }, { x: 3, y: 4 }, { x: 9, y: 12 },
];

test("a prepared line states its length and gives the place at any way along it", (): void => {
  const at: ReturnType<typeof prepareCutStation> = prepareCutStation(LINE);
  assert.equal(at.total, 17);
  assert.equal(at.total, cutLength(LINE));
  assert.deepEqual(at(0), { x: 0, y: 0 });
  assert.deepEqual(at(3), { x: 3, y: 0 });
  assert.deepEqual(at(5), { x: 3, y: 2 });
  assert.deepEqual(at(7), { x: 3, y: 4 });
  assert.deepEqual(at(12), { x: 6, y: 8 });
  assert.deepEqual(at(20), { x: 9, y: 12 });
  assert.equal(prepareCutStation([{ x: 1, y: 2 }]).total, 0);
  assert.equal(prepareCutStation([]).total, 0);
});

test("the length of a prepared line is read without measuring it again", (): void => {
  let reads: number = 0;
  const points: IAutoMovieVector2[] = LINE.map((point) => ({
    get x(): number {
      ++reads;
      return point.x;
    },
    y: point.y,
  }));
  const at: ReturnType<typeof prepareCutStation> = prepareCutStation(points);
  const prepared: number = reads;
  // A chord reads the x of both its ends once.
  assert.equal(prepared, 2 * (points.length - 1));
  for (let i: number = 0; i < 8; ++i) assert.equal(at.total, 17);
  assert.equal(reads, prepared);
});
