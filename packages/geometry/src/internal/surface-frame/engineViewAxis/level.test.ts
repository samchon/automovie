import assert from "node:assert/strict";
import { test } from "vitest";

import { level } from "./level";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";

const near = (actual: readonly number[], expected: readonly number[]): boolean =>
  actual.every((value: number, index: number): boolean => Math.abs(value - expected[index]!) < 1e-12);
// x = s and z = 5 through two knots: a natural cubic through two points is linear.
const axis = (): IAutoMovieViewAxis.IAxis =>
  level(
    [
      { station: 0, value: 0 },
      { station: 2, value: 2 },
    ],
    [
      { station: 0, value: 5 },
      { station: 2, value: 5 },
    ],
  );

void test("keeps u = +X and v = +Z with the origin on the drifting path", (): void => {
  const frame: IAutoMovieLoftSectionFrame = axis().at(1);
  assert.ok(near(frame.origin, [1, 1, 5]));
  assert.deepEqual(frame.u, [1, 0, 0]);
  assert.deepEqual(frame.v, [0, 0, 1]);
});

void test("differentiates the origin with a unit height rate", (): void => {
  const jet: IAutoMovieViewAxisJet.IJet | null = axis().jet!(1);
  assert.ok(near(jet!.first.origin, [1, 1, 0]));
  assert.ok(near(jet!.second.origin, [0, 0, 0]));
});
