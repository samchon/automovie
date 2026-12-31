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
    const crossing = arch([1, 0, 0, 1], [0, 0, 0, 0], 1);
    crossing.values[19] = -1;
    assert.ok(Math.abs(measureOmittedTrack(crossing, none, rest) - 180) < 1e-12);
    for (const axis of [[4, 0, 0, 0], [0, -4, 0, 0]]) {
      const wave = arch(rest, axis, 1);
      assert.ok(Math.abs(measureOmittedTrack(wave, none, rest) - 90) < 1e-12);
      assert.equal(measureOmittedTrack({
        ...wave, interpolation: "linear", values: [...rest, 0, 0, 0, -1],
      }, none, rest), 0);
    }
  });

  test.each([16, 32])("checks selection once for %i cubic pieces and shares their durations", (count) => {
    let selections = 0;
    let clocks = 0;
    const used = new Set([2]);
    const has = used.has.bind(used);
    used.has = (i) => {
      ++selections;
      return has(i);
    };
    const times = new Proxy(Array.from({ length: count + 1 }, (_, i) => i), {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++clocks;
        return Reflect.get(target, key, receiver);
      },
    });
    const track = (scale: number) => ({
      ...arch([0, 0, 0], [0, 0, 0], 1), times,
      values: times.flatMap(() => [-3 * scale, -4 * scale, 5, 3, 4, 50, 3 * scale, 4 * scale, 9]),
    });
    const rest = [0, 0, 0];
    const flat = track(0);
    const arching = track(4);
    const rising = { ...flat, values: times.flatMap((i) => [0, 0, 0, 3 * i, 4 * i, 50, 0, 0, 0]) };
    clocks = 0;
    assert.equal(measureOmittedTrack(flat, used, rest), 5);
    const initial = [selections, clocks];
    selections = clocks = 0;
    assert.equal(measureOmittedTrack(rising, used, rest), 5 * count);
    const monotone = [selections, clocks];
    selections = clocks = 0;
    assert.equal(measureOmittedTrack(arching, used, rest), 10);
    assert.ok(initial[0]! <= 3 && initial[1] === 0 && monotone[0]! <= 3 && monotone[1] === 0 &&
      selections <= 3 && clocks > 0 && clocks <= 2 * count,
    JSON.stringify([initial, monotone, [selections, clocks]]));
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
