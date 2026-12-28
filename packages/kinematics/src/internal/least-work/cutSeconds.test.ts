import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { distinctSeconds } from "../curve-writing/distinctSeconds";
import { cutSeconds } from "./cutSeconds";

test("the last half second of a repeated curve asks only for its middle knot", (): void => {
  for (const count of [32, 64, 8192]) {
    let visits = 0;
    const times = new Proxy(Float64Array.of(0, 0.5, 1), {
      get(target, key) {
        if (key !== "length") ++visits;
        return Reflect.get(target, key, target);
      },
    });
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times, coefficients: Float64Array.of(0, 1, 0, 0, 0.5, 1, 0, 0),
      repeats: { count, rise: Float64Array.of(1) },
    };
    const interval = { start: count - 0.75, end: count - 0.25 };
    assert.deepEqual(cutSeconds([null, curve], interval, [count, count - 0.5]), [interval.start, count - 0.5, interval.end]);
    assert.ok(visits <= 3 * Math.log2(count) + 20, String(visits));
  }
});

test("only the left pass supplies the end when the two sides round differently", (): void => {
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0.1, 0.15, 0.3),
    coefficients: new Float64Array(8), repeats: { count: 32, rise: Float64Array.of(0) },
  };
  const all = [0.1, ...Array.from({ length: 32 }, (_, i) => [0.15, 0.3].map((t) => t + i * (0.3 - 0.1))).flat()];
  for (const start of [0, ...all]) {
    const end = start + 0.2;
    assert.deepEqual(
      cutSeconds([curve], { start, end }, []),
      distinctSeconds([start, end, ...all.filter((one) => start < one && one < end)]),
    );
    assert.deepEqual(cutSeconds([curve], { start, end: start }, []), [start, start]);
  }
});

test("same-instant calculated curve knots yield to declared boundaries and other seconds", (): void => {
  const drift: number = 1.3000000000000003;
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1,
    times: Float64Array.of(0, drift, 2 - Number.EPSILON, 2),
    coefficients: new Float64Array(12),
  };
  const cuts = cutSeconds([curve], { start: 0, end: 2 }, [1.3]);
  assert.deepEqual(cuts, [0, 1.3, 2]);
});
