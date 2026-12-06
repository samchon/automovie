import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareRangeHumanElbow } from "./prepareRangeHumanElbow";

// Segments of 3/8 and 1/2 m, binary-exact: a 5/8 m reach is the right angle of
// a 3-4-5 triangle, a 7/8 m reach is straight and a 1/8 m reach fully folded.
const range = prepareRangeHumanElbow(0.375, 0.5);

test("measures the elbow's turn between two reaches by the law of cosines", () => {
  assert.equal(range(0.125, 0.625), Math.PI / 2);
  assert.equal(range(0.625, 0.875), Math.PI / 2);
  assert.equal(range(0.125, 0.875), Math.PI);
  // Reversed reaches give the opposite turn; equal ones none.
  assert.equal(range(0.875, 0.625), -Math.PI / 2);
  assert.equal(range(0.42, 0.42), 0);
});

test("clamps a reach beyond the straight arm or inside the folded one", () => {
  assert.equal(range(0.875, 1), 0);
  assert.equal(range(0, 0.125), 0);
  assert.equal(range(0, 1), Math.PI);
});
