import assert from "node:assert/strict";
import { test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { integrate } from "./integrate";
import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";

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

test("prepares a turn's axis once across the displacement quadrature", (): void => {
  let reads: number = 0;
  const axis: AutoMovieVector3Tuple = [0, 0, 1];
  const arc: IAutoMovieViewJointedPath.ITurn = {
    ...turn(Math.PI / 2),
    get axis(): AutoMovieVector3Tuple { ++reads; return axis; },
  };
  const result: AutoMovieVector3Tuple = integrate([1, 0, 1], arc, 2);
  assert.ok(Math.abs(result[2] - 2) < 1e-12);
  assert.equal(reads, 1);
  axis[2] = -1;
  const reverse: AutoMovieVector3Tuple = integrate([1, 0, 1], arc, 2);
  assert.ok(near(reverse, [result[0], -result[1], result[2]]));
});
