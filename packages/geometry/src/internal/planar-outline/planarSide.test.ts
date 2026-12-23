import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { planarSide } from "./planarSide";

void test("names the left side positive and the right side negative", (): void => {
  const from: IAutoMoviePlanarPoint = { x: 0, y: 0 };
  const to: IAutoMoviePlanarPoint = { x: 1, y: 0 };
  assert.equal(planarSide(from, to, { x: 0.5, y: 1 }), 1);
  assert.equal(planarSide(from, to, { x: 0.5, y: -1 }), -1);
  assert.equal(planarSide(from, to, { x: 7, y: 0 }), 0);
});

void test("calls a point on the line only when rounding alone parts them, at any size", (): void => {
  for (const size of [1e-9, 1, 1e9])
    for (let turn: number = 0; turn < 6; turn += 0.41) {
      const at = (along: number, aside: number): IAutoMoviePlanarPoint => ({
        x: size * (along * Math.cos(turn) - aside * Math.sin(turn)),
        y: size * (along * Math.sin(turn) + aside * Math.cos(turn)),
      });
      assert.equal(planarSide(at(1, 0), at(3, 0), at(2, 0)), 0);
      assert.equal(planarSide(at(1, 0), at(3, 0), at(2, 1e-12)), 1);
      assert.equal(planarSide(at(1, 0), at(3, 0), at(2, -1e-12)), -1);
    }
});
