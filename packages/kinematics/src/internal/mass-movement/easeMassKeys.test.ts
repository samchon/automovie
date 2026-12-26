import assert from "node:assert/strict";
import { test } from "vitest";

import { easeMassKeys } from "./easeMassKeys";

test("mass keys stay distinct when a take-up time rounds to either neighboring knot", (): void => {
  const place = { x: 0, y: 0, z: 0 };
  const rate = { x: 0, y: 1, z: 0 };
  const middle = 1.25;
  const nodes = [1, middle, 1.5].map((second) => ({ second, place }));
  const read = (span: number, interior: boolean) => easeMassKeys(
    interior ? nodes : [nodes[0]!, nodes[2]!],
    rate, rate, () => span, () => place,
  );
  const rounds = 0.25 - Number.EPSILON / 8;
  assert.ok(rounds < 0.25);
  for (const interior of [true, false]) {
    const keys = read(rounds, interior);
    assert.deepEqual(keys.map(({ second }) => second), [1, middle, 1.5]);
    for (const key of keys) assert.ok(Number.isFinite(key.rate.y));
  }
  const distinct = read(0.25 - Number.EPSILON, true);
  assert.deepEqual(
    distinct.map(({ second }) => second),
    [1, middle - Number.EPSILON, middle, middle + Number.EPSILON, 1.5],
  );
});
