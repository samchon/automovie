import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISeam } from "./ISeam";
import { readSeams } from "./readSeams";

const single: IAutoMovieStagedCurve = {
  kind: "scalar", width: 1,
  times: Float64Array.of(0, 0.5, 1),
  coefficients: Float64Array.of(0, 2, 0, 0, 1, 0, 0, 0),
};

test("a rising line proves all its translated joins without reading every pass", () => {
  for (const count of [512, 1024]) {
    let reads = 0;
    const curve = readSeams({
      ...single, repeats: { count, rise: Float64Array.of(1) },
      coefficients: new Proxy(Float64Array.of(0, 1, 0, 0, 0.5, 1, 0, 0), {
        get(array, key) {
          ++reads;
          return key === "slice" ? array.slice.bind(array) : Reflect.get(array, key, array);
        },
      }),
    });
    const seams: ISeam[] = [];
    curve.walk({ start: 0, end: count }, "slide", (one) => seams.push(one));
    assert.deepEqual(seams, []);
    assert.ok(reads < 100, String(reads));
  }
});

test("a terminal jump after a repeated line compares the held value including its rise", () => {
  const seams: ISeam[] = [];
  readSeams({
    ...single, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 1, 0, 0),
    repeats: { count: 8, rise: Float64Array.of(1) }, terminal: Float64Array.of(3),
  }).walk({ start: 0, end: 9 }, "slide", (one) => seams.push(one));
  assert.deepEqual(seams.map(({ second, sides, rate }) => [second, ...sides, rate]), [[8, 8, 10, 1]]);
});

test.each([1, 32, 64])("only the last active pass of %i is read, including its left neighbour", (count) => {
  let reads = 0;
  const curve = readSeams({
    ...single,
    times: new Proxy(single.times, {
      get(array, key) {
        if (key !== "length") ++reads;
        return Reflect.get(array, key, array);
      },
    }),
    ...(count > 1 && { repeats: { count, rise: Float64Array.of(1) } }),
  });
  const seams: ISeam[] = [];
  const from = count - 1;
  curve.walk({ start: from - 0.125, end: count + 1 }, "hinge", (one) => seams.push(one));
  assert.deepEqual(seams.map(({ second, sides, rate }) => [second, sides, rate]), [
    [from, [from, from], 2], [from + 0.5, [count, count], 2],
  ]);
  assert.ok(reads < 60, String(reads));
  assert.equal(curve.changesRate(from), count > 1);
  assert.ok(curve.changesRate(from + 0.5));
  assert.equal(curve.changesRate(count), false);
  assert.equal(curve.insideMovement(from), false);
  assert.ok(curve.insideMovement(from + 0.25));
  assert.equal(curve.insideMovement(from + 0.75), false);
});

test("equal spans compare a repeated seamless curve once at each distinct join", () => {
  for (const count of [8, 16]) {
    let reads = 0;
    const curve = readSeams({
      ...single, repeats: { count, rise: Float64Array.of(0) },
      coefficients: new Proxy(new Float64Array(8), {
        get(array, key) { ++reads; return Reflect.get(array, key, array); },
      }),
    });
    const seams: ISeam[] = [];
    curve.walk({ start: 0, end: count }, "hinge", (one) => seams.push(one));
    assert.deepEqual(seams, []);
    assert.ok(reads <= 48, String(reads));
  }
});

test("a jump at each new pass has the values of the two different passes", () => {
  const curve = readSeams({ ...single, repeats: { count: 4, rise: Float64Array.of(2) } });
  const list: ISeam[] = [];
  curve.walk({ start: 0.5, end: 3 }, "hinge", (one) => list.push(one));
  assert.deepEqual(list.map(({ second, sides }) => [second, ...sides]),
    [[1, 1, 2], [1.5, 3, 3], [2, 3, 4], [2.5, 5, 5]]);
  assert.equal(curve.insideMovement(2), false);
  assert.equal(curve.changesRate(2.25), false);
});

test("a moving curve keeps its last value with zero rate beyond its final pass", () => {
  const curve = readSeams({
    ...single, times: Float64Array.of(1, 2), coefficients: Float64Array.of(1, 2, 0, 0),
    repeats: { count: 3, rise: Float64Array.of(2) },
  });
  const list: ISeam[] = [];
  curve.walk({ start: 0, end: 5 }, "hinge", (one) => list.push(one));
  assert.deepEqual(list.map(({ second, rate, sides }) => [second, rate, ...sides]),
    [[1, 2, 1, 1], [4, 2, 7, 7]]);
  assert.equal(curve.changesRate(3), false);
});
