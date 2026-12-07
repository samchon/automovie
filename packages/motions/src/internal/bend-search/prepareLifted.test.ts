import assert from "node:assert/strict";
import { test } from "vitest";
import { prepareLifted } from "./prepareLifted";

test("keeps a rig interval without an axis frame", () => {
  const interval: [number, number] = [-5, 20];
  assert.equal(prepareLifted(undefined)(interval), interval);
});

test("maps the rig interval through the frame's sign and neutral, reordering a flipped one", () => {
  assert.deepEqual(prepareLifted({ sign: 1, neutral: 10 } as never)([-5, 20]), [5, 30]);
  assert.deepEqual(prepareLifted({ sign: -1, neutral: 10 } as never)([-5, 20]), [-10, 15]);
});
