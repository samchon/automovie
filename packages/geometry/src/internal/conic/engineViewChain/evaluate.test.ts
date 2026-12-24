import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluate } from "./evaluate";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";

// The quarter circle of radius 2: weight 1/sqrt(2) through the corner (2, 2).
const arc: IAutoMovieViewChain.IArc = {
  start: [2, 0],
  control: [2, 2],
  end: [0, 2],
  weight: Math.SQRT1_2,
  span: [0, Math.PI / 2],
  curvature: [0.5, 0.5],
};

test("reads the ends and the circle between them", (): void => {
  assert.deepEqual(evaluate(arc, 0), [2, 0]);
  assert.deepEqual(evaluate(arc, 1), [0, 2]);
  const middle = evaluate(arc, 0.5);
  assert.ok(Math.abs(middle[0] - Math.SQRT2) < 1e-15 && Math.abs(middle[1] - Math.SQRT2) < 1e-15);
  for (const t of [0.1, 0.3, 0.7, 0.9]) assert.ok(Math.abs(Math.hypot(...evaluate(arc, t)) - 2) < 1e-15);
});
