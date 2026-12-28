import assert from "node:assert/strict";
import { nclose, ulps, vclose } from "@automovie/config";
import type { IAutoMovieMotionGround } from "@automovie/interface";
import { describe, test } from "vitest";

import { readImprintedGround } from "./readImprintedGround";

// A slope of a quarter along x.
const length: number = Math.sqrt(1 + 1 / 16);
const ground: IAutoMovieMotionGround = {
  height: (x: number): number => x / 4,
  normal: () => ({ x: -0.25 / length, y: 1 / length, z: 0 }),
  friction: (): number => 0.7,
};
const at = readImprintedGround(ground, 0.5, [{ x: 2, z: 2, ground: 0.25, height: 0.15, free: 0.25, history: [[1, -0.2], [3, -0.1]] }]);

describe("readImprintedGround", () => {
  test("reads the last change at or before the second", () => {
    assert.equal(at(0.5), ground);
    assert.ok(nclose(at(1).height(1, 1), 0.05, ulps(0.25, 2)));
    assert.ok(nclose(at(2.9).height(1, 1), 0.05, ulps(0.25, 2)));
    assert.ok(nclose(at(3).height(1, 1), 0.15, ulps(0.25, 2)));
    assert.equal(at(3).friction!(1, 1), 0.7);
  });

  test("lies bilinear between the columns with the normal of that surface", () => {
    const read = at(1);
    // Half way along x and a quarter along z from the point: 0.2 * 0.5 * 0.75 deep.
    assert.ok(nclose(read.height(1.25, 1.125), 0.3125 - 0.075, ulps(0.3125, 8)));
    // Along x the slope is 0.25 + 0.2 * 0.75 / 0.5, along z 0.2 * 0.5 / 0.5.
    const [x, z] = [0.55, 0.2];
    const size: number = Math.sqrt(x * x + 1 + z * z);
    const expected = { x: -x / size, y: 1 / size, z: -z / size };
    assert.ok(vclose(read.normal!(1.25, 1.125)!, expected, ulps(1, 16)));
    const sample = read.sample!(1.25, 1.125);
    assert.equal(sample.height, read.height(1.25, 1.125));
    assert.deepEqual(sample.normal, read.normal!(1.25, 1.125));
  });

  test("keeps the ground itself away from the print, and an unknown normal unknown", () => {
    assert.deepEqual(at(1).normal!(5, 5), ground.normal!(5, 5));
    const plain = readImprintedGround({ height: (): number => 0 }, 1, [{ x: 0, z: 0, ground: 0, height: -1, free: 0, history: [[0, -1]] }]);
    assert.equal(plain(0).normal!(0.5, 0), null);
    assert.deepEqual(plain(0).sample!(0.5, 0), { height: -0.5, normal: null });
  });

  test("skips history lookups when ground normal is absent and shares one interpolation in sample (MX40)", () => {
    let historyReads: number = 0;
    const rawHistory: [number, number][] = [[0, -1], [2, -0.5]];
    const history = new Proxy(rawHistory, {
      get(target, prop, receiver) {
        if (prop === "0" || prop === "1") ++historyReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const plain = readImprintedGround(
      { height: (): number => 0 },
      1,
      [{ x: 0, z: 0, ground: 0, height: -1, free: 0, history }],
    );
    const before: number = historyReads;
    assert.equal(plain(1).normal!(0.5, 0.5), null);
    assert.equal(historyReads, before);

    // Control: combined sample with normal reads the column history once, not separately for height and normal.
    const withNormal = readImprintedGround(
      { height: (): number => 0, normal: () => ({ x: 0, y: 1, z: 0 }) },
      1,
      [{ x: 0, z: 0, ground: 0, height: -1, free: 0, history }],
    );
    const start: number = historyReads;
    const h: number = withNormal(1).height(0.5, 0.5);
    const heightCost: number = historyReads - start;
    const startSample: number = historyReads;
    const s = withNormal(1).sample!(0.5, 0.5);
    const sampleCost: number = historyReads - startSample;
    assert.equal(s.height, h);
    assert.ok(s.normal !== null);
    assert.equal(sampleCost, heightCost);
  });
});
