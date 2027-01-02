import assert from "node:assert/strict";
import type { IAutoMovieExportError } from "@automovie/interface";
import { describe, it } from "vitest";

import type { IDeliveryTrack } from "./IDeliveryTrack";
import { refineDeliveryTrack } from "./refineDeliveryTrack";

/**
 * A scalar sampled channel. The weight metric is the component maximum, so
 * the residual of a linear chord against a parabola has a closed form.
 */
function track(keys: readonly (readonly [number, number])[]): IDeliveryTrack {
  return {
    channel: { source: ["model", "m", "part", "p"], path: "weights", interpolation: "sampled",
      times: keys.map(([t]: readonly [number, number]): number => t) },
    width: 1,
    metric: "weight",
    measure: "component",
    keys: new Map(keys.map(([t, v]: readonly [number, number]): [number, number[]] => [t, [v]])),
  };
}

/** Run refinement and record every evaluator read as production would see it. */
function refine(
  target: IDeliveryTrack, start: number, tolerance: number, evaluate: (time: number) => number,
): { failure: IAutoMovieExportError | null; reads: number[]; told: IAutoMovieExportError[] } {
  const reads: number[] = [];
  const told: IAutoMovieExportError[] = [];
  const failure: IAutoMovieExportError | null = refineDeliveryTrack(target, start, tolerance, (time: number): number[] => {
    reads.push(time);
    return [evaluate(time)];
  }, "transfer", (error: IAutoMovieExportError): void => { told.push(error); });
  return { failure, reads, told };
}

describe("refineDeliveryTrack", (): void => {
  // The even endpoint wins a binary32 tie on either side of 1.25.
  it.each([-1, 1])("keeps both distinct keys at a midpoint tie on side %i", (side): void => {
    const origin: number = 8;
    const even: number = origin + 1.25;
    const odd: number = even + side * 2 ** -23;
    const left: number = Math.min(even, odd);
    const right: number = Math.max(even, odd);
    const middle: number = even + side * 2 ** -24;
    const endpoints = [[left, 0], [right, 1]] as const;
    const target: IDeliveryTrack = track(endpoints);
    const result = refine(target, origin, 0.01, () => 0);
    assert.equal(result.failure, null);
    assert.deepEqual(result.reads, [left + 2 ** -25, middle, right - 2 ** -25]);
    assert.deepEqual(result.told.map(({ kind, value }) => [kind, value]), [["interval", middle]]);
    assert.deepEqual([...target.keys], [[left, [0]], [right, [1]]]);

    for (const centered of [true, false]) {
      const borrowed: IDeliveryTrack = track(endpoints);
      const pivot: number = centered ? middle : even + side * 2 ** -25;
      const told: IAutoMovieExportError[] = [];
      assert.equal(refineDeliveryTrack(borrowed, origin, 0.01,
        () => assert.fail("A rejected pivot must not acquire another pose"),
        "transfer", (error) => told.push(error), () => assert.fail("No child exists"),
        [left, pivot, right, centered]), null);
      assert.deepEqual(told.map(({ kind, value }) => [kind, value]), [["interval", pivot]]);
      assert.deepEqual([...borrowed.keys], [[left, [0]], [right, [1]]]);
    }
  });

  it("rejects a foreign cut at an endpoint but retains a distinct excursion and its encodable shoulder", (): void => {
    const unit: number = 2 ** -23;
    const left: number = 9.25;
    const right: number = left + 4 * unit;
    const rejected: number = left + unit / 4;
    const cut: number = left + 1.25 * unit;
    const target: IDeliveryTrack = track([[left, 0], [right, 0]]);
    const told: IAutoMovieExportError[] = [];
    assert.equal(refineDeliveryTrack(target, 8, 0.01,
      (time) => [time === rejected ? 2 : time === cut ? 1 : 0],
      "transfer", (error) => told.push(error), undefined, undefined, [rejected, cut]), null);
    assert.deepEqual(told.slice(0, 2).map(({ kind, value }) => [kind, value]),
      [["interval", rejected], ["interval", left + unit]]);
    assert.deepEqual([...target.keys].sort(([a], [b]) => a - b),
      [[left, [0]], [cut, [1]], [left + 2 * unit, [0]], [right, [0]]]);
  });

  it("keeps the pivot of an unrepresentable borrowed child and tells it", (): void => {
    const left: number = 1;
    const right: number = 1 + 2 ** -24;
    const target: IDeliveryTrack = track([[left, 0], [right, 1]]);
    const reads: number[] = [];
    const told: string[] = [];
    const middle: number = (left + right) / 2;
    assert.equal(refineDeliveryTrack(target, 0, 1e-3, (t: number): number[] => { reads.push(t); return [t]; }, "transfer",
      (error: IAutoMovieExportError): void => { told.push(error.kind); }, undefined, [left, middle, right, true]), null);
    assert.deepEqual(told, ["interval"]);
    assert.deepEqual(reads, [middle]);
    assert.ok(target.keys.has(middle));
  });
  // At one second a binary32 step is eight units of 2^-26. Rounding
  // either key inward can strand the nearest quarter outside the chord.
  it.each([
    ["collapsed encoded keys", 0, 1, 1 + 2 ** -24],
    ["unrepresentable source quarter", 1, 1, 1 + Number.EPSILON],
    ["first quarter", 0, 1 + 5 * 2 ** -26, 1 + 13 * 2 ** -26],
    ["last quarter", 0, 1 + 3 * 2 ** -26, 1 + 11 * 2 ** -26],
  ] as const)("locates %s before evaluating any pose", (_label: string, start: number, left: number, right: number): void => {
    const target: IDeliveryTrack = track([[left, 0], [right, 1]]);
    const { failure, reads, told } = refine(target, start, 1e-3, (t: number): number => (t - left) / (right - left));
    assert.deepEqual(reads, []);
    assert.equal(failure, null);
    assert.deepEqual([...target.keys.keys()], [left, right]);
    const [found]: IAutoMovieExportError[] = told;
    assert.ok(told.length === 1 && found?.kind === "interval");
    assert.deepEqual(JSON.parse(found.path), ["clip", "transfer", "model", "m", "part", "p", "weights"]);
    assert.ok(typeof found.value === "number" && found.value >= left && found.value <= right);
  });

  // For f(t) = (t - t0)^2 a chord over width w misses by w^2 / 4 at its
  // midpoint and by 3 w^2 / 16 at its quarter points. Splitting stops at the
  // first width w with w^2 / 4 <= tolerance. With leaves of width h / 2^d,
  // the quarter points of all visited intervals form the grid h / 2^(d + 2),
  // so exactly 2^(d + 2) - 1 distinct interior instants need one read each.
  it.each([
    // [label, origin, left, right, tolerance as a fraction of h^2, leaf depth]
    ["dyadic unit, two levels", 0, 0, 1, 1 / 50, 2],
    ["dyadic unit, three levels", 0, 0, 1, 1 / 70, 3],
    ["NTSC frames 7 to 13 from the clip origin", 0, 7 * 1001 / 24000, 13 * 1001 / 24000, 1.5 / 64, 2],
    ["NTSC frames 7 to 13, one level deeper", 0, 7 * 1001 / 24000, 13 * 1001 / 24000, 0.5 / 64, 3],
    ["NTSC frames 7 to 13 with a local origin", 7 * 1001 / 24000, 7 * 1001 / 24000, 13 * 1001 / 24000, 1.5 / 64, 2],
  ] as const)("reads each quarter-point instant once: %s", (_label: string, origin: number, left: number, right: number, scale: number, depth: number): void => {
    const h: number = right - left;
    function f(t: number): number { return (t - left) ** 2; }
    const target: IDeliveryTrack = track([[left, f(left)], [right, f(right)]]);
    const { failure, reads } = refine(target, origin, scale * h * h, f);
    assert.equal(failure, null);

    const cells: number = 1 << (depth + 2);
    assert.equal(reads.length, cells - 1, "one evaluator read per distinct instant");
    assert.equal(new Set(reads).size, reads.length, "no instant is read twice");
    const sorted: number[] = [...reads].sort((a: number, b: number): number => a - b);
    sorted.forEach((time: number, k: number): void =>
      assert.ok(Math.abs(time - (left + (k + 1) * h / cells)) <= 1e-12 * (1 + Math.abs(right)),
        `read ${k} lies on the h / ${cells} grid`));

    // Keys gain exactly the leaf boundaries, each holding the evaluator value.
    const leaves: number = 1 << depth;
    const keys: number[] = [...target.keys.keys()].sort((a: number, b: number): number => a - b);
    assert.equal(keys.length, leaves + 1);
    keys.forEach((time: number, k: number): void => {
      assert.ok(Math.abs(time - (left + k * h / leaves)) <= 1e-12 * (1 + Math.abs(right)));
      assert.ok(Math.abs(target.keys.get(time)![0]! - f(time)) <= 1e-15);
    });

    // The analytic midpoint residual assumes exact endpoint times and
    // ordinates. NTSC knots move under FLOAT packing, so independently
    // replay their line in barycentric form at the actual probes.
    const leaf: number = h / leaves;
    if (left === 0 && right === 1) assert.equal(target.residual, leaf * leaf / 4);
    let expected: number = 0;
    let witness: number = left;
    for (let i: number = 1; i < keys.length; ++i) {
      const a: number = keys[i - 1]!;
      const b: number = keys[i]!;
      const packed: Float32Array = Float32Array.of(a - origin, b - origin, f(a), f(b));
      const x: number = packed[0]!;
      const y: number = packed[1]!;
      for (const t of sorted) {
        if (!(a < t && t < b)) continue;
        const u: number = t - origin;
        const line: number = ((y - u) * packed[2]! + (u - x) * packed[3]!) / (y - x);
        const error: number = Math.abs(line - f(t));
        if (error > expected) {
          expected = error;
          witness = t;
        }
      }
    }
    // Both evaluation orders interpolate nonnegative ordinates up to h².
    // The two weighted products, sum, divide and final subtractions incur
    // fewer than eight binary64 epsilon units at this scale.
    assert.ok(Math.abs(target.residual! - expected) <= 8 * Number.EPSILON * h * h);
    assert.equal(target.witness, witness);
    assert.ok(target.residual! <= scale * h * h);
    const phase: number = (target.witness! - left) / leaf;
    assert.ok(Math.abs(phase - Math.round(phase - 0.5) - 0.5) <= 1e-9, "witness is a leaf midpoint");
  });

  it("accepts an affine evaluator after one interval of checks", (): void => {
    function f(t: number): number { return 3 - 2 * t; }
    const target: IDeliveryTrack = track([[0, f(0)], [1, f(1)]]);
    const { failure, reads } = refine(target, 0, 1e-9, f);
    assert.equal(failure, null);
    assert.deepEqual([...reads].sort((a: number, b: number): number => a - b), [0.25, 0.5, 0.75]);
    assert.deepEqual([...target.keys.keys()], [0, 1]);
    assert.ok((target.residual ?? 0) <= 1e-15);
  });

  it("splits a lobe pair that vanishes at the midpoint", (): void => {
    // sin(2 pi t) equals the zero chord at 0, 1/2 and 1 but reaches 1 at 1/4.
    function f(t: number): number { return Math.sin(2 * Math.PI * t); }
    const target: IDeliveryTrack = track([[0, 0], [1, 0]]);
    const { failure, reads } = refine(target, 0, 0.5, f);
    assert.equal(failure, null);
    assert.equal(new Set(reads).size, reads.length, "no instant is read twice");
    for (const time of [0.25, 0.5, 0.75]) assert.ok(target.keys.has(time), `key at ${time}`);
    // Every final chord stays within the tolerance at a dense independent probe.
    const keys: number[] = [...target.keys.keys()].sort((a: number, b: number): number => a - b);
    for (let i: number = 1; i < keys.length; ++i) {
      const a: number = keys[i - 1]!;
      const b: number = keys[i]!;
      for (let j: number = 1; j < 16; ++j) {
        const t: number = a + (j / 16) * (b - a);
        assert.ok(Math.abs(f(a) + (j / 16) * (f(b) - f(a)) - f(t)) <= 0.5);
      }
    }
  });

  it("returns the evaluator's refusal unchanged and stops reading", (): void => {
    const refusal: IAutoMovieExportError = {
      domain: "export", kind: "binding", severity: "error", path: "p", value: 0.25,
      expected: "a sample", reason: "unavailable", fix: "retry",
    };
    const target: IDeliveryTrack = track([[0, 0], [1, 1]]);
    let calls: number = 0;
    const failure: IAutoMovieExportError | null = refineDeliveryTrack(target, 0, 1e-3, (): IAutoMovieExportError => {
      ++calls;
      return refusal;
    }, "transfer", (): void => {});
    assert.equal(failure, refusal);
    assert.equal(calls, 1);
    assert.deepEqual([...target.keys.keys()], [0, 1]);
  });
});
