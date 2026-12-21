import assert from "node:assert/strict";
import { test } from "vitest";

import { placeHumanDistalSections } from "./placeHumanDistalSections";

test("a rounded knuckle carries its local sections when the palm length changes", () => {
  function place(length: number) {
    return placeHumanDistalSections(
      { centres: [[0, 0, 0], [length, 0, 0], [length, 30, 0]], halves: [5] },
      { wrist: 0, knuckle: 1 },
      [
        { at: ["wrist", 2], depth: 12, breadth: 20 },
        { at: ["knuckle", -1.73], depth: 8, breadth: 14 },
        { at: ["knuckle", 2.82], depth: 7, breadth: 13 },
      ],
    );
  }
  // Integrating cos(pi/2 * (10t³ - 15t⁴ + 6t⁵)) over the 10 mm turn
  // gives 5.88 mm of setback. Its midpoint is 0.88 mm before the joint.
  assert.deepEqual(place(40), [
    { stationMm: 2, depth: 12, breadth: 20 },
    { stationMm: 37.39, depth: 8, breadth: 14 },
    { stationMm: 41.94, depth: 7, breadth: 13 },
  ]);
  assert.deepEqual(place(47).map((row) => row.stationMm), [2, 44.39, 48.94]);
});
