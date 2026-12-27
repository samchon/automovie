import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieParameterizeSweepSection } from "@automovie/interface";

import { countSweepColumns } from "./countSweepColumns";

const circle = (radius: number): IAutoMovieParameterizeSweepSection.IResult => ({
  segments: 4,
  point: (t) => ({ x: radius * Math.cos(2 * Math.PI * t), y: radius * Math.sin(2 * Math.PI * t) }),
});

describe("countSweepColumns", () => {
  test("takes as many columns as the largest circle asks", () => {
    for (const [radius, deviation] of [[0.5, 1e-3], [2, 1e-3], [2, 1e-4]] as const) {
      const count: number = countSweepColumns([circle(radius / 4), circle(radius)], deviation);
      const miss = (n: number): number => radius * (1 - Math.cos(Math.PI / n));
      assert.equal(count % 4, 0);
      assert.ok(miss(count) <= deviation * (1 + 1e-9) && miss(count - 8) > deviation, `${count}`);
    }
  });

  test("keeps a small circle round", () => {
    for (const radius of [1e-4, 0.002]) {
      const count = countSweepColumns([circle(radius)], 1e-3);
      assert.equal(count, 20);
      assert.ok(360 / count <= 20 && radius * (1 - Math.cos(Math.PI / count)) <= 0.001);
    }
  });
});
