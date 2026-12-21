import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITimeConstraint } from "./ITimeConstraint";
import { scheduleTimes } from "./scheduleTimes";

test("pin an origin, retain zero edges and obey both sides of each interval", () => {
  const result: ReturnType<typeof scheduleTimes> = scheduleTimes(4, [
    { from: 0, to: 1, lower: 2, upper: 2 },
    { from: 1, to: 2, lower: 0, upper: 0 },
    { from: 2, to: 3, lower: [1, 1.5], upper: [2, 2.5] },
    { from: 0, to: 3, upper: 3.5 },
  ]);
  assert.ok(result.success);
  for (const [i, time] of [0, 2, 2, 3.5].entries())
    assert.ok(nclose(result.value[i], time, 0));
  const unbound: ReturnType<typeof scheduleTimes> =
    scheduleTimes(3, [{ from: 1, to: 2, upper: 0 }]);
  assert.ok(!unbound.success && unbound.type === "origin" && unbound.index === 1);
});

test("a disconnected cycle identifies the actual parallel edge and excludes its tail", () => {
  const result: ReturnType<typeof scheduleTimes> = scheduleTimes(4, [
    { from: 1, to: 2, upper: 2 },
    { from: 1, to: 2, upper: 1 },
    { from: 1, to: 2, lower: 2 },
    { from: 2, to: 3, upper: -5 },
  ]);
  assert.ok(!result.success && result.type === "cycle");
  assert.equal(result.path.length, 2);
  assert.equal(result.high, -(1n << 1074n));
  for (const [i, edge] of result.path.entries()) {
    assert.equal(edge.to, result.path[1 - i].from);
    assert.equal(edge.constraint, edge.side === "upper" ? 1 : 2);
  }
});

test("resolve cancellation from original doubles in either order", () => {
  for (const weights of [
    [-1, -(0.5 * Number.EPSILON), 1],
    [1, 0.5 * Number.EPSILON, -1, -(0.25 * Number.EPSILON)],
    [1, 0, -1],
  ]) {
    const rows: ITimeConstraint[] = weights.map((upper: number, from: number): ITimeConstraint => ({
      from, to: (from + 1) % weights.length, upper,
    }));
    for (const order of [rows, rows.slice().reverse()]) {
      const result: ReturnType<typeof scheduleTimes> = scheduleTimes(rows.length, order);
      if (weights[0] === -1) assert.ok(!result.success && result.type === "cycle");
      else if (weights[1] === 0) assert.ok(result.success);
      else assert.ok(result.success || result.type === "uncertain");
    }
  }
});

test("distinguish input uncertainty, an independent contradiction and output rounding", () => {
  const row: ITimeConstraint = { from: 0, to: 1, lower: [1, 2], upper: 1 };
  const uncertain: ReturnType<typeof scheduleTimes> = scheduleTimes(2, [row]);
  assert.ok(!uncertain.success && uncertain.type === "indeterminate");
  assert.ok(uncertain.low < 0n && uncertain.high === 0n);
  const contradiction: ReturnType<typeof scheduleTimes> = scheduleTimes(3, [
    { from: 2, to: 2, upper: -Number.MIN_VALUE }, row,
  ]);
  assert.ok(!contradiction.success && contradiction.type === "cycle");
  const rounded: ReturnType<typeof scheduleTimes> = scheduleTimes(3, [
    { from: 0, to: 1, lower: 1, upper: 1 },
    { from: 1, to: 2, lower: 0.5 * Number.EPSILON, upper: 0.5 * Number.EPSILON },
  ]);
  assert.ok(!rounded.success && rounded.type === "uncertain");
  assert.ok(!scheduleTimes(1, [{ from: 0, to: 0, upper: [2, 1] }]).success);
});

test("small two-way networks agree with exhaustive integer assignments", () => {
  for (let a: number = -2; a <= 2; a++)
    for (let b: number = -2; b <= 2; b++)
      for (let c: number = -2; c <= 2; c++) {
        let possible: boolean = false;
        for (let x: number = -2; x <= a; x++)
          for (let y: number = -2; y <= b; y++)
            if (y - x >= c) possible = true;
        const result: ReturnType<typeof scheduleTimes> = scheduleTimes(3, [
          { from: 0, to: 1, lower: -2, upper: a },
          { from: 0, to: 2, lower: -2, upper: b },
          { from: 1, to: 2, lower: c },
        ]);
        assert.equal(result.success, possible);
      }
});
