import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { holdPose } from "./holdPose";

describe("Incremental Cholesky active-set holdPose", (): void => {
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
    const state: IPoseState = {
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
});
