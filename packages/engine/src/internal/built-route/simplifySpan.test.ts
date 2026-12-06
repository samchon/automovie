import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { simplifySpan } from "./simplifySpan";

const run = (
  points: readonly IAutoMovieVector3[],
  epsilon: number,
  shortcut: (a: IAutoMovieVector3, b: IAutoMovieVector3) => boolean,
): number[] => {
  const kept: number[] = [];
  simplifySpan(points, 0, points.length - 1, epsilon, shortcut, kept);
  return kept;
};
const point = (x: number, y: number): IAutoMovieVector3 => ({ x, y, z: 0 });

void test("keeps nothing inside an admitted straight span", (): void => {
  assert.deepEqual(run([point(0, 0), point(1, 0), point(2, 0), point(3, 0)], 0.1, () => true), []);
});

void test("keeps the farthest point and splits until each shortcut is within tolerance", (): void => {
  const bump: IAutoMovieVector3[] = [point(0, 0), point(1, 0), point(2, 1), point(3, 0), point(4, 0)];
  // The flanking points lie 1/sqrt(5) from their shortcuts: inside 0.5, outside 0.1.
  assert.deepEqual(run(bump, 0.5, () => true), [2]);
  assert.deepEqual(run(bump, 0.1, () => true), [1, 2, 3]);
});

void test("keeps every point when no shortcut is admitted", (): void => {
  assert.deepEqual(run([point(0, 0), point(1, 0), point(2, 0), point(3, 0)], 0.1, () => false), [1, 2]);
});
