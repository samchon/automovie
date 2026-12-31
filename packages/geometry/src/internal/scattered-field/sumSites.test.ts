import assert from "node:assert/strict";

import { test } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { sumSites } from "./sumSites";

for (const dimensions of [3, 4] as const)
  test.each([8, 16])(`a ${dimensions}D sum skips strengths and trailing axes for %i excluded sites`, (count) => {
    const width = dimensions + 3;
    const data = new Float64Array(width * (count + 1));
    let expected = width;
    for (let i = 0; i < count; ++i) {
      const axis = i % dimensions;
      data[i * width + axis] = i % 2 ? -2 : 3;
      expected += axis + 1;
    }
    data[count * width + dimensions - 1] = 1;
    data.set([64, -128, 192], count * width + dimensions);
    let reads = 0;
    const sites = new Proxy(data, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    // At half reach (1 - d)^5 (5d + 1) = 7/64.
    assert.deepEqual(sumSites(sites, dimensions, 2, [0, 0, 0, 0]), [7, -14, 21]);
    assert.equal(reads, expected);
  });

for (const dimensions of [3, 4] as const)
  test.each([8, 16])(`a ${dimensions}D sum rejects %i diagonal misses after two coordinates`, (count: number): void => {
    const width: number = dimensions + 3;
    function probe(unit: number): number {
      const data: Float64Array = new Float64Array(width * (count + 1));
      for (let i: number = 0; i < count; ++i) {
        data.set([3 * unit, (i % 2 ? -3 : 3) * unit], i * width);
        data.set([8, 9, 10], i * width + dimensions);
      }
      data[count * width + dimensions - 1] = 2 * unit;
      data.set([64, -128, 192], count * width + dimensions);
      let reads: number = 0;
      const sites: Float64Array = new Proxy(data, {
        get(target: Float64Array, key: string | symbol): unknown {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      });
      assert.deepEqual(sumSites(sites, dimensions, 4 * unit, [0, 0, 0, 0]), [7, -14, 21]);
      return reads;
    }
    // Each miss has squared radius 18 for a squared reach of 16.
    // At the larger scale the unscaled squares would overflow.
    const bound: number = count * 2 + width;
    assert.ok(probe(powerOfTwo(600)) > bound);
    assert.ok(probe(1) <= bound);
  });
