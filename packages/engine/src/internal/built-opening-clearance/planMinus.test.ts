import assert from "node:assert/strict";
import { test } from "vitest";
import { planMinus } from "./planMinus";

test("points from the right operand to the left", () => {
  assert.deepEqual(planMinus({ x: 5, y: 1 }, { x: 2, y: 4 }), { x: 3, y: -3 });
});
