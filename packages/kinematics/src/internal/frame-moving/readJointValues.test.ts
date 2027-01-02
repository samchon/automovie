import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readJointValues } from "./readJointValues";

const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;

function curve(...knots: number[]): IAutoMovieStagedCurve {
  return {
    kind: "scalar", width: 1, times: Float64Array.from(knots),
    coefficients: Float64Array.from(knots.slice(1).flatMap((_, i) =>
      i === 0 ? [-0, -0, -0, -0] : [10 * i, -i, 0.25, 0.5])),
  };
}

function pieces(coordinates: IAutoMovieStagedCurve[]): IAutoMovieResolvedPieces {
  return {
    body: 0, holder: -1, interval: { start: 0, end: 8 }, place: null, attitude: null,
    coordinates, still: new Float64Array(coordinates.length),
  };
}

test.each([8, 16])("joint clocks after two misses read at most two knots per matching axis of %i", (count) => {
  let reads = 0;
  const tail = Array.from({ length: count }, (_, i) => {
    const axis = curve(0, 1, 2 + i / 32, 5, 8);
    return {
      ...axis,
      times: new Proxy(axis.times, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      }),
    };
  });
  const input = pieces([curve(0, 4, 8), curve(0, 2, 6, 8), curve(0, 1, 2, 5, 8), ...tail]);
  const rates = new Float64Array(input.coordinates.length);
  const values = readJointValues(input, 3, "right", rates);
  assert.ok(reads <= 2 * count);
  reads = 0;
  const expected = input.still.slice();
  const speeds = input.still.slice();
  input.coordinates.forEach((axis, i) => readStagedCurve(axis!, 3, "right", expected, speeds, i));
  assert.ok(reads > 2 * count);
  assert.deepEqual(values, expected);
  assert.deepEqual(rates, speeds);
});

test("joint clocks respect both sides after a shorter clock, reverse seek, repeat and retime", () => {
  const changed = curve(-0, 0.5, 2, 4);
  const axes = [
    curve(0, 0.25, 0.5, 1, 2, 4), curve(0, 2, 4), changed,
    { ...curve(0, 1, 2), repeats: { count: 2, rise: Float64Array.of(3) } },
    { ...curve(0, 1, 4), terminal: Float64Array.of(42) },
  ];
  const input = pieces(axes);
  for (const knot of [2, 1.25, 2]) {
    changed.times[2] = knot;
    for (const t of [4, 2, 1.25, 1, 0.5, -0, 2, 4]) {
      for (const side of ["left", "right"] as const) {
        const expected = input.still.slice();
        const speeds = input.still.slice();
        axes.forEach((axis, i) => readStagedCurve(axis, t, side, expected, speeds, i));
        const rates = input.still.slice();
        const values = readJointValues(input, t, side, rates);
        const plain = readJointValues(input, t, side);
        for (let i = 0; i < axes.length; ++i) {
          assert.ok(Object.is(values[i], expected[i]));
          assert.ok(Object.is(plain[i], expected[i]));
          assert.ok(Object.is(rates[i], speeds[i]));
        }
      }
    }
  }
});
