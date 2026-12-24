import assert from "node:assert/strict";
import { test } from "vitest";

import { raiseHumanHair } from "./raiseHumanHair";

test("a point under the skin rises onto it, and one over it stays", (): void => {
  const points: Float64Array = Float64Array.from([0.05, 0, 0, 0, 0.2, 0]);
  const head: { readonly radius: () => number } = { radius: (): number => 0.1 };
  raiseHumanHair(points, 0, head);
  raiseHumanHair(points, 3, head);
  assert.ok(points[0]! > 0.1 && points[0]! < 0.101);
  assert.deepEqual([...points.subarray(1)], [0, 0, 0, 0.2, 0]);
});

test("a point over the open neck stays", (): void => {
  const points: Float64Array = Float64Array.from([0, -0.05, 0]);
  raiseHumanHair(points, 0, { radius: (): null => null });
  assert.deepEqual([...points], [0, -0.05, 0]);
});
