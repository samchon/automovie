import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMonotoneInverse } from "../../index";

describe("AutoMovieGeometryMonotoneInverse", () => {
  const { prepare } = AutoMovieGeometryMonotoneInverse;

  test("reads a valve calibration in either traversal order without extrapolation", () => {
    const valve: [number, number][] = [[-0, 8], [10, 4], [12, 1]];
    for (const rows of [valve, [...valve].reverse()]) {
      const result = prepare(rows);
      assert.ok(result.success);
      const read = result.value;
      for (const output of [1 - Number.EPSILON / 2, 8 + 8 * Number.EPSILON, Infinity, NaN])
        assert.deepEqual(read(output), {
          success: false, value: null,
          errors: [{
            domain: "geometry", kind: "measurement", severity: "error",
            path: "$input.output", value: output, expected: "An output in [1, 8]",
            reason: "The sampled branch does not bracket this output.",
            fix: "Choose an output on the branch or extend its samples.",
          }],
        });
      for (const [pressure, opening] of [[1, 12], [5, 7.5], [8, -0], [2.5, 11], [4, 10], [5, 7.5]] as const)
        assert.deepEqual(read(pressure), { success: true, value: opening });
    }
  });

  test("reports independent ambiguous axes in row order without sorting or dropping samples", () => {
    const expected = (path: string, value: number, direction: string) => ({
      domain: "geometry", kind: "measurement", severity: "error",
      path, value, expected: `A strictly ${direction} coordinate`,
      reason: "The coordinate repeats or reverses along the branch.",
      fix: "Choose a single branch with strictly ordered inputs and outputs.",
    });
    assert.deepEqual(prepare([[0, 2], [1, -0], [1, 0], [-1, 1]]), {
      success: false, value: null,
      errors: [
        expected("$input.samples[2][0]", 1, "increasing"),
        expected("$input.samples[2][1]", 0, "decreasing"),
        expected("$input.samples[3][0]", -1, "increasing"),
        expected("$input.samples[3][1]", 1, "decreasing"),
      ],
    });
    for (const rows of [[], [[0, 1]]] as const)
      assert.deepEqual(prepare(rows), {
        success: false, value: null,
        errors: [{
          domain: "geometry", kind: "measurement", severity: "error",
          path: "$input.samples", value: rows.length, expected: "At least two samples",
          reason: "A segment needs two endpoints.",
          fix: "Supply the endpoints of one monotone branch.",
        }],
      });
    assert.deepEqual(prepare([[0, 1], [1, 1]]), {
      success: false, value: null,
      errors: [{ ...expected("$input.samples[1][1]", 1, "increasing"), expected: "A distinct coordinate" }],
    });
    assert.deepEqual(prepare([[0, 1], [Infinity, NaN], [2, 3]]), {
      success: false, value: null,
      errors: [Infinity, NaN].map((value, column) => ({
        domain: "geometry", kind: "measurement", severity: "error",
        path: `$input.samples[1][${column}]`, value,
        expected: "A representable interpolation coordinate",
        reason: "This coordinate cannot define a linear segment.",
        fix: "Supply a measured coordinate within the binary64 range.",
      })),
    });
  });

  test("rounds once across overflowing spans, cancellation and subnormal ties", () => {
    const huge: number = Number.MAX_VALUE;
    const tiny: number = Number.MIN_VALUE;
    const identity = prepare([[-huge, -huge], [huge, huge]]);
    assert.ok(identity.success);
    for (const output of [tiny, -1, 0, -tiny, huge / 2])
      assert.deepEqual(identity.value(output), { success: true, value: output });
    const nearZero = prepare([[-tiny, 0], [2 * tiny, 6]]);
    assert.ok(nearZero.success);
    assert.deepEqual(nearZero.value(1), { success: true, value: -0 });
    assert.deepEqual(nearZero.value(5), { success: true, value: 2 * tiny });
    const third = prepare([[0, 0], [1, 3]]);
    assert.ok(third.success);
    assert.deepEqual(third.value(1), { success: true, value: 1 / 3 });
  });

  test("bounds the withheld error of a square-law calibration and snapshots edits", () => {
    // For x = y², the chord error (y-a)(b-y) peaks at h²/4.
    for (const count of [8, 16]) {
      let reads: number = 0;
      const rows: [number, number][] = Array.from({ length: count + 1 }, (_, i) => {
        const y: number = i / count;
        return [y * y, y];
      });
      const watched = new Proxy(rows, {
        get(source, key, receiver) {
          if (typeof key === "string" && key !== "length") ++reads;
          return Reflect.get(source, key, receiver);
        },
      });
      const prepared = prepare(watched);
      assert.ok(prepared.success);
      assert.equal(reads, count + 1);
      const tolerance: number = 1 / (4 * count * count);
      for (let i: number = count - 1; i >= 0; --i) {
        const y: number = (i + 0.5) / count;
        const x = prepared.value(y);
        assert.ok(x.success);
        const error: number = x.value - y * y;
        assert.ok(error > 0 && error <= tolerance);
      }
      assert.equal(reads, count + 1);
      reads = 0;
      for (let i: number = count - 1; i >= 0; --i) {
        const y: number = (i + 0.5) / count;
        const fresh = prepare(watched);
        assert.ok(fresh.success);
        assert.deepEqual(fresh.value(y), prepared.value(y));
      }
      assert.ok(reads > count + 1);
      rows[0]![0] = -1;
      const edited = prepare(watched);
      assert.ok(edited.success);
      assert.deepEqual(edited.value(0), { success: true, value: -1 });
      rows[0]![1] = 1;
      assert.equal(prepare(watched).success, false);
      assert.deepEqual(prepared.value(0), { success: true, value: 0 });
      rows[0] = [0, 0];
      const restored = prepare(watched);
      assert.ok(restored.success);
      assert.deepEqual(restored.value(0.3), prepared.value(0.3));
    }
  });
});
