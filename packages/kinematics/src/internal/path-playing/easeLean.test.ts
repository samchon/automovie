import assert from "node:assert/strict";
import { test } from "vitest";

import { remapPart } from "../path-laying/remapPart";
import { easeLean } from "./easeLean";
import { easePushes } from "./easePushes";

test("a change of pace inside a cubic retains the unspent part across later borders", () => {
  // x = t^3 over both pieces. The new clock starts halfway into the
  // first piece, then crosses the knot at twice the original rate.
  const part = remapPart({
    times: [0, 1, 2],
    coefficients: [0, 0, 0, 1, 1, 3, 3, 1],
  }, 1, [[0, 0.5], [0.25, 0.75], [0.75, 1.75]]);
  assert.deepEqual(part.times, [0, 0.25, 0.375, 0.75]);
  assert.deepEqual(part.coefficients, [
    0.125, 0.75, 1.5, 1,
    0.421875, 3.375, 9, 8,
    1, 6, 12, 8,
  ]);
});

test.each([32, 64])("cuts %i adjacent cubics once and keeps every eased coefficient", (count) => {
  let reads = 0;
  const times = Array.from({ length: count + 1 }, (_, i) => i);
  const coefficients = times.slice(0, -1).flatMap((i) => [i, 0, 0, 0]);
  const part = remapPart({
    times: new Proxy(times, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    }),
    coefficients,
  }, 1, times.map((i) => [i, i]));
  assert.deepEqual(part, { times, coefficients });
  assert.ok(reads <= 8 * count, String(reads));
  const lean = easeLean({
    kind: "scalar", width: 1,
    times: Float64Array.from(times), coefficients: Float64Array.from(coefficients),
  }, times.slice(1, -1).map((second) => ({ second, value: 1, rate: 0 })), 0.001);
  const expected = [0, 0, 0, 0];
  for (let i = 1; i < count; ++i)
    expected.push(i - 1, 0, 24, -64, i - 0.5, 0, 24, -64, i, 0, 0, 0);
  assert.deepEqual([...lean.coefficients], expected);
});

test.each([32, 64])("visits only nearby push changes for %i straight parts", (count) => {
  let reads = 0;
  const { stretches, jumps } = easePushes(Array.from({ length: count }, (_, i) => ({
    get from() { ++reads; return i; },
    get to() { ++reads; return i + 1; },
    fastest: 1, speeds: [1, 1] as const,
    read: () => ({ value: [i % 2, 10, 0], rate: [0, 0, 0] }),
    bound: () => [11, 0, 0, 0, 0] as const,
  })), 10, 0.001);
  assert.equal(stretches.length, 3 * count - 2);
  assert.equal(jumps.length, count - 1);
  for (let i = 1; i < count; ++i) {
    const before = stretches[3 * i - 2]!;
    const after = stretches[3 * i - 1]!;
    assert.equal(before.to, i);
    assert.equal(after.from, i);
    assert.deepEqual(before.read(i), after.read(i));
    assert.deepEqual(before.read(i), { value: [0.5, 10, 0], rate: [0, 0, 0] });
  }
  assert.ok(reads <= 24 * count, String(reads));
});
