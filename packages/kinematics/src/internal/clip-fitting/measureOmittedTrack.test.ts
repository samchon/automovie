import type { IAutoMovieTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureOmittedTrack } from "./measureOmittedTrack";

const none: ReadonlySet<number> = new Set();

function arch(value: number[], slope: number[], end: number): IAutoMovieTrack {
  const zero = slope.map(() => 0);
  return {
    channel: { kind: "node", node: "n", path: value.length === 4 ? "rotation" : value.length === 3 ? "translation" : "weights" },
    times: [0, end],
    values: [...zero, ...value, ...slope, ...slope.map((x) => -x), ...value, ...zero],
    interpolation: "cubicspline",
  };
}

describe("measureOmittedTrack", (): void => {
  test("counts a cubic excursion between equal keys in source seconds", () => {
    for (const span of [1, 2]) {
      const wave = arch([0], [1], span);
      assert.equal(measureOmittedTrack(wave, none), span / 4);
      assert.equal(measureOmittedTrack(wave, new Set([0])), 0);
      assert.equal(measureOmittedTrack(arch([2], [0], span), none), 0);
      for (const interpolation of ["linear", "step"] as const)
        assert.equal(measureOmittedTrack({ ...wave, values: [2, 2], interpolation }, none), 0);
    }
    const skew = arch([0], [1], 1);
    skew.values[3] = 0;
    assert.ok(Math.abs(measureOmittedTrack(skew, none) - 4 / 27) <= Number.EPSILON);
  });

  test("measures just the remaining axes of a partially carried vector", () => {
    const rest = [1, 2, 3];
    const wave = arch(rest, [3, 4, 0], 4);
    assert.equal(measureOmittedTrack(wave, none, rest), 5);
    assert.equal(measureOmittedTrack(wave, new Set([0]), rest), 4);
    assert.equal(measureOmittedTrack(wave, new Set([0, 1]), rest), 0);
  });

  test("normalizes the cubic attitude and follows the short rotation arc", () => {
    const rest = [0, 0, 0, 1];
    for (const axis of [[4, 0, 0, 0], [0, -4, 0, 0]]) {
      const wave = arch(rest, axis, 1);
      assert.ok(Math.abs(measureOmittedTrack(wave, none, rest) - 90) < 1e-12);
      assert.equal(measureOmittedTrack({
        ...wave, interpolation: "linear", values: [...rest, 0, 0, 0, -1],
      }, none, rest), 0);
    }
  });

  test("reads a long scalar recording without a call argument per key", () => {
    for (const count of [16, 32]) {
      const track = arch([0], [1], 1);
      let reads: number = 0;
      const values = new Proxy(Array.from({ length: count }, (_, i) => i), {
        get(array, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(array, key, receiver);
        },
      });
      const line = { ...track, values, times: Array.from({ length: count }, (_, i) => i), interpolation: "linear" as const };
      assert.equal(measureOmittedTrack(line, none), count - 1);
      assert.equal(reads, count);
      assert.equal(measureOmittedTrack(line, new Set([0])), 0);
      assert.equal(reads, count);
    }
  });
});
