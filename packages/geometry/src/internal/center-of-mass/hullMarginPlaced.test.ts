import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { makeRng } from "../test/engine/makeRng";
import { planMarginOracle } from "../test/engine/planMarginOracle";
import type { ISeededPlacement } from "../test/engine/ISeededPlacement";
import { seededPlacement } from "../test/engine/seededPlacement";
import { prepareHullMargin } from "./prepareHullMargin";
import { prepareResolveCenterOfMassMargin } from "./prepareResolveCenterOfMassMargin";

/** Compare a margin with the plain oracle's, turned about +Y, moved and sized. */
function compare(
  draw: (rng: () => number) => IAutoMovieVector3[],
  prepare: (support: readonly IAutoMovieVector3[]) => (point: IAutoMovieVector3) => number,
): void {
  for (const seed of [1, 2, 3, 4, 5])
    for (const factor of [1e-3, 1, 1e3]) {
      const rng: () => number = makeRng(seed);
      const support: IAutoMovieVector3[] = draw(rng);
      const expected: (point: IAutoMovieVector3) => number = planMarginOracle(support);
      const { place, reach }: ISeededPlacement = seededPlacement(rng, factor, true);
      const margin: (point: IAutoMovieVector3) => number = prepare(support.map(place));
      const signs: Set<number> = new Set();
      for (let i: number = 0; i < 40; ++i) {
        const point: IAutoMovieVector3 = { x: 3 * rng() - 1.5, y: 3 * rng() - 1.5, z: 3 * rng() - 1.5 };
        const [actual, wanted]: number[] = [margin(place(point)), factor * expected(point)];
        signs.add(Math.sign(wanted!));
        assert.ok(
          Math.abs(actual! - wanted!) <= 1e-14 * (reach + 3 * factor),
          `seed ${seed}, size ${factor}: ${actual} is not ${wanted}`,
        );
      }
      assert.deepEqual([...signs].sort((a: number, b: number): number => a - b), [-1, 1]);
    }
}

describe("the margin of a support that is turned, moved and sized", () => {
  test("is the plain margin of a hull that is given, sized", () => {
    compare(
      (rng: () => number): IAutoMovieVector3[] =>
        Array.from({ length: 9 }, (_: unknown, k: number): IAutoMovieVector3 => {
          const turn: number = (2 * Math.PI * (k + 0.8 * rng())) / 9;
          return { x: Math.cos(turn), y: 0, z: Math.sin(turn) };
        }),
      prepareHullMargin,
    );
  });

  test("is the plain margin of scattered points at any height, sized", () => {
    compare(
      (rng: () => number): IAutoMovieVector3[] =>
        Array.from({ length: 30 }, (): IAutoMovieVector3 => ({ x: 2 * rng() - 1, y: rng(), z: 2 * rng() - 1 })),
      prepareResolveCenterOfMassMargin,
    );
  });
});
