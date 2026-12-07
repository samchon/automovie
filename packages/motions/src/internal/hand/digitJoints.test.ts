import assert from "node:assert/strict";
import { test } from "vitest";
import { digitJoints } from "./digitJoints";

test("keeps only the shape's joints of the given digit", () => {
  const shown = {
    leftIndexProximal: [10, 0, 0] as const,
    leftIndexDistal: [20, 0, 0] as const,
    leftMiddleProximal: [30, 0, 0] as const,
    rightIndexProximal: [40, 0, 0] as const,
  };
  assert.deepEqual(digitJoints("leftIndex" as never, shown), {
    leftIndexProximal: [10, 0, 0],
    leftIndexDistal: [20, 0, 0],
  });
  assert.deepEqual(digitJoints("leftThumb" as never, shown), {});
});
