import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanCanals } from "./readHumanCanals";

test("a witnessed canal rim retains its separate attachment chart", () => {
  const coordinates = Float64Array.of(0, 2, 0, 0, 3, 0, 0, 4, 0, 1, 5, 0);
  const input = { coordinates, owners: ["head.mass", "nose.nostril.left"] };
  const surfaceNet = {
    rims: {}, splits: [],
    cuts: [
      { owner: 1, occurrence: { stock: [0], cutter: [1] }, edges: Int32Array.of(0, 1) },
      { owner: 1, occurrence: null, edges: Int32Array.of(2, 3) },
    ],
  };
  assert.deepEqual(readHumanCanals({ ...input, surfaceNet }), Int32Array.of(1, 1, -1, 1));
  assert.deepEqual(readHumanCanals(input), Int32Array.of(-1, -1, -1, 1));
  assert.equal(coordinates[0], 0);
});
