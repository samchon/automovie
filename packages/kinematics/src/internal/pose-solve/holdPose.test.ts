import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { holdPose } from "./holdPose";

describe("Incremental Cholesky active-set holdPose", (): void => {
  test("zero slope keeps equations and both bound flags without reading the cost of a step", (): void => {
    const freedoms: readonly IPoseProblem.IFreedom[] = [0, 1, 2].map((coordinate) => ({
      body: 0, kind: "slide", axis: -1, coordinate, scale: 1, width: 1, step: 0.5, cost: 1, comfort: null, habit: true,
    }));
    const equation: IPoseRow = {
      statement: 0, part: null, pair: -1, value: 0, lower: 0, upper: 0, tolerance: 1, unit: "m",
      rate: 0, drift: 0, weight: 1, change: Float64Array.of(1, 0, 0), along: null, limit: null,
    };
    const limit = { type: "limit", body: "cart", part: "rail", field: "range", limit: { value: 0, unit: "m" } } as const;
    let reads = 0;
    const hold = (offset: number) => holdPose({ freedoms }, {
      rows: [[equation, equation, { ...equation, lower: -1 }, { ...equation, upper: 1 }]],
      ease: {
        cost: offset * offset, weights: Float64Array.of(1, 1, 1), offsets: Float64Array.of(offset, 0, -0),
        get bends() { ++reads; return Float64Array.of(1, 1, 1); },
      },
      box: {
        least: Float64Array.of(-1, 0, 0), most: Float64Array.of(1, 1, 0), limits: Array(6).fill(null), dents: [],
        lines: [{ terms: [[0, 2], [1, -3]], room: 0, limit }],
      },
    });
    const held = hold(0);
    assert.equal(reads, 0);
    assert.deepEqual(held.atLeast, Uint8Array.of(0, 1, 1));
    assert.deepEqual(held.atMost, Uint8Array.of(0, 0, 1));
    assert.deepEqual(held.pressed, Int8Array.of(0, 0, 0));
    assert.deepEqual(held.rows.map(({ side, presses, load }) => [side, presses, load]), [
      [0, true, 0], [0, true, 0], [1, false, 0], [-1, false, 0], [1, false, 0],
    ]);
    assert.deepEqual(held.rows.at(-1), { row: null, limit, change: Float64Array.of(2, -3, 0), side: 1, presses: false, load: 0 });
    assert.equal(hold(1e-200).rows[0]!.load, 1e-200);
    assert.equal(reads, 1);
  });

  test("16 and 32 separate slides release their rows without multiplying unrelated columns", (): void => {
    for (const count of [16, 32]) {
      const width = count + 2;
      const freedoms: readonly IPoseProblem.IFreedom[] = Array.from({ length: width }, (_, coordinate) => ({
        body: 0, kind: "slide", axis: -1, coordinate, scale: 1, width: 1, step: 0.5, cost: 1, comfort: null, habit: true,
      }));
      let reads = 0;
      const rows: IPoseRow[] = Array.from({ length: count }, (_, i) => {
        const direction = new Float64Array(width);
        direction[i] = 1;
        return {
          statement: i, part: null, pair: -1, value: 0, lower: -1, upper: 0, tolerance: 1, unit: "m",
          rate: 0, drift: 0, weight: 1, along: null, limit: null,
          change: new Proxy(direction, {
            get(target, key) {
              if (typeof key === "string" && Number.isInteger(Number(key))) ++reads;
              return Reflect.get(target, key, target);
            },
          }),
        };
      });
      const offsets = Float64Array.from(freedoms, (_, i) => i % 2 ? -1 : 1);
      const least = new Float64Array(width).fill(-1);
      least.fill(0, count);
      const held = holdPose({ freedoms }, {
        rows: [rows],
        ease: { cost: width / 2, weights: new Float64Array(width).fill(1), bends: new Float64Array(width).fill(1), offsets },
        box: { least, most: new Float64Array(width).fill(1), limits: Array(2 * width).fill(null), lines: [], dents: [] },
      });
      assert.ok(reads <= width * count + 2 * count, String(reads));
      assert.deepEqual(held.rows.map(({ presses, load }) => [presses, load]),
        rows.map((_, i) => i % 2 ? [true, -1] : [false, 0]));
      assert.deepEqual([...held.pressed.slice(count)], [-1, 0]);
    }
  });

  test("dropping two interior rows keeps the loads of the surrounding equations", (): void => {
    const freedoms: readonly IPoseProblem.IFreedom[] = [0, 1, 2, 3].map((coordinate) => ({
      body: 0, kind: "slide", axis: -1, coordinate, scale: 1, width: 1, step: 0.5, cost: 1, comfort: null, habit: true,
    }));
    const rows = [[1, 0, 0, 0], [1, 1, 0, 0], [1, 0, 1, 0], [1, 0, 0, 1]].map((values, i): IPoseRow => ({
      statement: i, part: null, pair: -1, value: 0, lower: i === 1 || i === 2 ? -1 : 0, upper: 0, tolerance: 1,
      unit: "m", rate: 0, drift: 0, weight: 1, change: Float64Array.from(values), along: null, limit: null,
    }));
    const held = holdPose({ freedoms }, {
      rows: [rows],
      ease: { cost: 15, weights: Float64Array.of(1, 1, 1, 1), bends: Float64Array.of(1, 1, 1, 1), offsets: Float64Array.of(4, 3, 2, 1) },
      box: { least: new Float64Array(4).fill(-1), most: new Float64Array(4).fill(1), limits: Array(8).fill(null), lines: [], dents: [] },
    });
    assert.deepEqual(held.rows.map(({ presses, load }) => [presses, load]), [[true, 3], [false, 0], [false, 0], [true, 1]]);
  });

  test("restores rank when releasing a clamped unknown makes an untouched dependent row independent", (): void => {
    const freedoms: readonly IPoseProblem.IFreedom[] = [
      {
        body: 0,
        kind: "slide",
        axis: -1,
        coordinate: 0,
        scale: 1,
        width: 1,
        step: 0.5,
        cost: 1,
        comfort: null,
        habit: true,
      },
      {
        body: 0,
        kind: "slide",
        axis: -1,
        coordinate: 1,
        scale: 1,
        width: 1,
        step: 0.5,
        cost: 1,
        comfort: null,
        habit: true,
      },
    ];
    // Row 0 = [1, 1], Row 1 = [1, 0].
    // With unknown 1 initially clamped at its lower bound (least[1] = 0),
    // over free unknown 0 alone both rows are [1], so Row 1 is initially dependent (repeats[1] = 1).
    // Slope = [0, -2] pulls unknown 1 positively off its lower bound, releasing unknown 1.
    // Row 1 has change[1] === 0 (untouched by u=1), yet releasing u=1 makes Row 0 and Row 1
    // linearly independent with unique loads [lambda0 = -2, lambda1 = +2] satisfying N^T lambda = slope.
    const row0: IPoseRow = {
      statement: 0,
      part: null,
      pair: -1,
      value: 0,
      lower: 0,
      upper: 0,
      tolerance: 1,
      unit: "m",
      rate: 0,
      drift: 0,
      weight: 1,
      change: Float64Array.of(1, 1),
      along: null,
      limit: null,
    };
    const row1: IPoseRow = {
      statement: 1,
      part: null,
      pair: -1,
      value: 0,
      lower: 0,
      upper: 0,
      tolerance: 1,
      unit: "m",
      rate: 0,
      drift: 0,
      weight: 1,
      change: Float64Array.of(1, 0),
      along: null,
      limit: null,
    };
    const state: Omit<IPoseState, "scene"> = {
      pose: { bodies: [] },
      rows: [[row0, row1]],
      misses: [{ most: 0, sum: 0 }],
      departure: Float64Array.of(0, -2),
      ease: {
        cost: 2,
        weights: Float64Array.of(1, 1),
        bends: Float64Array.of(1, 1),
        offsets: Float64Array.of(0, -2),
      },
      box: {
        least: Float64Array.of(-1, 0),
        most: Float64Array.of(1, 1),
        limits: [null, null, null, null],
        lines: [],
        dents: [],
      },
      findings: [],
    };

    const held = holdPose({ freedoms }, state);
    assert.equal(held.pressed[1], 0, "unknown 1 must be released from its lower bound");
    assert.ok(
      Math.abs(held.rows[0]!.load - -2) < 1e-10,
      `expected row 0 load -2, got ${held.rows[0]!.load}`,
    );
    assert.ok(
      Math.abs(held.rows[1]!.load - 2) < 1e-10,
      `expected row 1 load 2, got ${held.rows[1]!.load}`,
    );
  });

  test("an unknown without room presses only as far as the row or its own slope draws it", (): void => {
    const freedoms: readonly IPoseProblem.IFreedom[] = [0, 1].map((coordinate) => ({
      body: 0, kind: "turn", axis: -1, coordinate, scale: 1, width: 1, step: 0.5, cost: 1, comfort: null, habit: true,
    }));
    // Unknown 0 is free and unknown 1 has no room. The row holds x0 + share * x1.
    // At rest the load of the row balances slope0, so it draws unknown 1 up by
    // share * slope0 - slope1.
    const sideOf = (share: number, slope0: number, slope1: number): number => {
      const row: IPoseRow = {
        statement: 0, part: null, pair: -1, value: 0, lower: 0, upper: 0, tolerance: 1, unit: "m",
        rate: 0, drift: 0, weight: 1, change: Float64Array.of(1, share), along: null, limit: null,
      };
      return holdPose({ freedoms }, {
        rows: [[row]],
        ease: { cost: 1, weights: Float64Array.of(1, 1), bends: Float64Array.of(1, 1), offsets: Float64Array.of(slope0, slope1) },
        box: { least: Float64Array.of(-1, 0), most: Float64Array.of(1, 0), limits: [null, null, null, null], lines: [], dents: [] },
      }).pressed[1]!;
    };
    // Nothing draws a lock in a branch that the row does not move.
    assert.equal(sideOf(0, 2, 0), 0);
    assert.equal(sideOf(0, 0, 0), 0);
    // The row draws the lock to either side, also against the lock's own slope.
    assert.equal(sideOf(1, 2, 0), 1);
    assert.equal(sideOf(-1, 2, 0), -1);
    assert.equal(sideOf(1, 2, 1), 1);
    // The row and the slope balance each other.
    assert.equal(sideOf(1, 2, 2), 0);
    assert.equal(sideOf(0, 0, -1), 1);
    assert.equal(sideOf(0, 0, 1), -1);
  });
});
