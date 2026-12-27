import type { IAutoMovieStagedCurve, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { playSquat } from "../test/playSquat";
import { sourceCoordinate } from "./sourceCoordinate";

test("a left rate at a rounded seam changes on the same side as playback", () => {
  const { motion } = playSquat();
  const times = Float64Array.of(0.1, 0.15, 0.3);
  const count: number = 32;
  const period: number = times[2]! - times[0]!;
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times,
    coefficients: Float64Array.of(0, 0.375, 0, 0, 0.01875, -0.125, 0, 0),
    repeats: { count, rise: Float64Array.of(0) },
  };
  const interval = { start: 0, end: 7 };
  const staged: IAutoMovieStagedMotion = {
    ...motion, interval, curves: [...motion.curves, curve],
    bodies: motion.bodies.map((body, index) => index === 0 ? body : {
      ...body, exists: [interval], coordinates: Int32Array.of(motion.curves.length, -1),
    }),
  };
  const source = sourceCoordinate(staged, { body: 1, coordinates: Int32Array.of(0), shares: null }, interval, 1, "m/s");
  let different: number = 0;
  for (let pass = 1; pass < count; ++pass) {
    const start: number = times[0]! + pass * period;
    const end: number = times[2]! + (pass - 1) * period;
    if (start !== end) ++different;
    assert.ok(source.cuts.includes(start) && source.cuts.includes(end));
    for (const t of [start, end]) {
      const left = source.read(t, "left");
      const right = source.read(t, "right");
      assert.ok(left.type === "range" && right.type === "range");
      assert.equal(left.first, t <= start ? -0.125 : 0.375);
      assert.equal(right.first, t < start ? -0.125 : 0.375);
    }
  }
  assert.ok(different > 0);
});

test("a left rate at a late seam skips prior passes and keeps the two sides of a turn", () => {
  const { motion } = playSquat();
  const use = { body: 1, coordinates: Int32Array.of(0, 1), shares: null };
  for (const count of [65536, 131072]) {
    let reads: number = 0;
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1,
      times: new Proxy(Float64Array.of(0, 1, 2), {
        get(target, key) {
          if (key !== "length") ++reads;
          return Reflect.get(target, key, target);
        },
      }),
      coefficients: Float64Array.of(0, 0.125, 0, 0, 0.125, -0.125, 0, 0),
      repeats: { count, rise: Float64Array.of(0) },
    };
    const end: number = 2 * count;
    const interval = { start: 0, end };
    const staged: IAutoMovieStagedMotion = {
      ...motion, interval, curves: [...motion.curves, curve],
      bodies: motion.bodies.map((body, index) => index === 0 ? body : {
        ...body, exists: [interval], coordinates: Int32Array.of(motion.curves.length, motion.curves.length),
      }),
    };
    const source = sourceCoordinate(staged, use, { start: end - 3, end }, 1, "m/s");
    for (const [at, sign] of [[end - 1, 1], [end - 2, -1], [end - 1, 1]] as const) {
      reads = 0;
      const left = source.read(at, "left");
      const right = source.read(at, "right");
      assert.ok(left.type === "range" && right.type === "range");
      assert.equal(left.first, 0.25 * sign);
      assert.equal(right.first, -0.25 * sign);
      assert.ok(reads <= 8 * Math.log2(count) + 80, String(reads));
    }
  }
});
