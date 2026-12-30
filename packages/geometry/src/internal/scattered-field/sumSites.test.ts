import assert from "node:assert/strict";

import { test } from "vitest";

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
