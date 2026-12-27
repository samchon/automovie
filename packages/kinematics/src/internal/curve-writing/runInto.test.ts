import assert from "node:assert/strict";
import { test } from "vitest";

import { runInto } from "./runInto";

test("a stop crossing the first seam keeps both end rates without expanding future passes", () => {
  let reads = 0;
  const curve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 1, 0, 0),
    repeats: {
      count: 131072,
      rise: new Proxy(Float64Array.of(1), {
        get(array, key) {
          if (key === "0") ++reads;
          return Reflect.get(array, key, array);
        },
      }),
    },
  } as const;
  const result = runInto(curve, 1, 1.5);
  assert.deepEqual(result.times, Float64Array.of(0, 1, 1.5));
  assert.deepEqual(result.coefficients, Float64Array.of(0, 1, 0, 0, 1, 1, 0, 0));
  // One rise per endpoint and at most three passes around the cut.
  assert.ok(reads > 0 && reads <= 5, String(reads));
});

test.each([1, 65536, 131072])("a stop follows %d complete cubics without changing them", (count) => {
  const times = Float64Array.from({ length: count + 2 }, (_, i) => i);
  const coefficients = new Float64Array(4 * (count + 1));
  for (let i = 0; i <= count; ++i) coefficients.set([i, 1, 0, 0], 4 * i);
  coefficients[3] = -0;
  const given = { kind: "scalar", width: 1, times, coefficients } as const;
  const result = runInto(given, count, count + 0.5);
  assert.deepEqual(result.times.subarray(0, -1), times.subarray(0, -1));
  assert.equal(result.times.at(-1), count + 0.5);
  assert.deepEqual(result.coefficients, coefficients);
});
