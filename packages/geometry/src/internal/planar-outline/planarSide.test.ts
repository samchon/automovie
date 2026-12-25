import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { planarSide } from "./planarSide";

void test("names the left side positive and the right side negative", (): void => {
  const from: IAutoMovieVector2 = { x: 0, y: 0 };
  const to: IAutoMovieVector2 = { x: 1, y: 0 };
  assert.equal(planarSide(from, to, { x: 0.5, y: 1 }), 1);
  assert.equal(planarSide(from, to, { x: 0.5, y: -1 }), -1);
  assert.equal(planarSide(from, to, { x: 7, y: 0 }), 0);
});

void test("decides by the coordinates as they are unless they may be off", (): void => {
  const over: readonly [number, number] = [0.5, 0.5 + 2 ** -53];
  assert.equal(planarSide([0, 0], [1, 1], over), 1);
  assert.equal(planarSide([0, 0], [1, 1], [0.5, 0.5]), 0);
  assert.equal(planarSide([0, 0], [1, 1], over, 2 ** -53), 0);
});

void test("calls a point on the line only when rounding alone parts them, at any size", (): void => {
  for (const size of [1e-9, 1, 1e9])
    for (let turn: number = 0; turn < 6; turn += 0.41) {
      const at = (along: number, aside: number): IAutoMovieVector2 => ({
        x: size * (along * Math.cos(turn) - aside * Math.sin(turn)),
        y: size * (along * Math.sin(turn) + aside * Math.cos(turn)),
      });
      const side = (aside: number): number => {
        const of = [at(1, 0), at(3, 0), at(2, aside)] as const;
        return planarSide(...of, planarRounding(of, "x", "y"));
      };
      assert.equal(side(0), 0);
      assert.equal(side(1e-12), 1);
      assert.equal(side(-1e-12), -1);
    }
});
