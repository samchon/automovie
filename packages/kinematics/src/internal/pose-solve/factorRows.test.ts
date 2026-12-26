import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareBalance } from "./prepareBalance";

test("a vanishing derivative cannot pin a direction needed by a position row", (): void => {
  const noise: number = Number.EPSILON;
  const balance: ReturnType<typeof prepareBalance> = prepareBalance(
    [Float64Array.of(noise, 0), Float64Array.of(4, 0), Float64Array.of(0, noise)],
    Float64Array.of(1, 1),
    Uint8Array.of(1, 1),
  );
  const step: Float64Array = balance.pull(balance.load(Float64Array.of(0, 2, noise)));
  assert.ok(Math.abs(step[0]! - 0.5) <= Number.EPSILON);
  assert.ok(Math.abs(step[1]! - 1) <= Number.EPSILON);
  assert.deepEqual([...balance.repeats], [1, 0, 0]);
});
