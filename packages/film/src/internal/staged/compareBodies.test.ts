import assert from "node:assert/strict";
import { test } from "vitest";

import { compareBodies } from "./compareBodies";

test("a limb that jumps over a cut is found although the root stays", (): void => {
  const before: Parameters<typeof compareBodies>[0] =
    { values: Float64Array.of(0, 4), frames: Float64Array.of(0, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1) };
  const after: Parameters<typeof compareBodies>[0] = { values: Float64Array.of(30, 3.5),
    frames: Float64Array.of(0, 1, 0, 0, 0, 0, 1, 1, 1, 0.2, Math.sin(Math.PI / 12), 0, 0, Math.cos(Math.PI / 12)) };
  const turned: ReturnType<typeof compareBodies> = compareBodies(before, after, "rotation");
  assert.equal(turned.number, 1);
  assert.ok(Math.abs(turned.change - Math.PI / 6) < 1e-7);
  assert.deepEqual(compareBodies(before, after, "translation"), { number: 1, change: 0.2 });
  assert.deepEqual(compareBodies(before, after, "translation", [0]), { number: 0, change: 0 });
  assert.deepEqual(compareBodies(before, after, "values", [1]), { number: 1, change: 0.5 });
  assert.deepEqual(compareBodies(before, after, "values"), { number: 0, change: 30 });
  assert.deepEqual(compareBodies({ values: new Float64Array(), frames: before.frames }, { values: new Float64Array(), frames: after.frames }, "values"),
    { number: -1, change: 0 });
});
