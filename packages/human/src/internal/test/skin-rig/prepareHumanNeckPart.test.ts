import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanNeckPart } from "./prepareHumanNeckPart";

test("cutting the neck keeps sharp points and maps a chart back to nonuniform rows and chords", (): void => {
  const rows = [60, 65, 80, 120, 150].map((y): AutoMovieVector3Tuple[] =>
    [[0, y, 0], [1, y, 0], [1, y, 4], [0, y, 4]]);
  const { sketch, locate } = prepareHumanNeckPart({
    rows, detail: 2, half: 3, places: [0, 1, 2, 5, 10], corners: [3],
    turns: [{ row: 0, points: [1] }, { row: 2, points: [2] }, { row: 4, points: [0] }],
  }, 100, 130);
  assert.deepEqual(sketch.rows, rows.slice(1, 4));
  assert.deepEqual(sketch.places, [1, 2, 5]);
  assert.deepEqual(sketch.turns, [{ row: 1, points: [2] }]);
  assert.deepEqual(sketch.corners, [3]);
  assert.deepEqual(sketch.start, [0.5, 65, 2]);
  assert.deepEqual(sketch.end, [0.5, 120, 2]);
  assert.deepEqual(locate(0.25, 0.2), { rows: [1, 2], columns: [1, 2] });
  assert.deepEqual(locate(1.75, -0.1), { rows: [2, 3], columns: [3, 0] });
  assert.deepEqual(locate(-0.2, 1), { rows: ["start", 1], columns: [0, 1] });
  assert.deepEqual(locate(2.1, 0.55), { rows: [3, "end"], columns: [2, 3] });
});
