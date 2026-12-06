import type { AutoMovieVector3Tuple, IAutoMovieViewJointedPath } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { integrate } from "./integrate";

const turn = (angle: number): IAutoMovieViewJointedPath.ITurn => ({ centre: 1, half: 1, angle, axis: [0, 0, 1], setback: 0, start: 0 });
const near = (actual: readonly number[], expected: readonly number[]): boolean =>
  actual.every((value: number, index: number): boolean => Math.abs(value - expected[index]!) < 1e-12);

void test("integrates an unturned tangent to the travelled length", (): void => {
  assert.ok(near(integrate([1, 0, 0], turn(0), 3), [3, 0, 0]));
  assert.ok(near(integrate([1, 0, 0], turn(Math.PI / 2), 0), [0, 0, 0]));
});

void test("displaces a full right-angle turn equally along both segments", (): void => {
  // The smoothstep is symmetric about the turn's middle, so the x and y travel match.
  const sum: AutoMovieVector3Tuple = integrate([1, 0, 0], turn(Math.PI / 2), 2);
  assert.ok(Math.abs(sum[0] - sum[1]) < 1e-12);
  assert.ok(sum[0] > 0 && sum[0] < 2);
  assert.equal(sum[2], 0);
});
