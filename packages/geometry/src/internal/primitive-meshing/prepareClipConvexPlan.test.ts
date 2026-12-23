import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareClipConvexPlan } from "./prepareClipConvexPlan";

const p = (x: number, z: number): IAutoMovieVector3 => ({ x, y: 0, z });
const plan = (points: IAutoMovieVector3[]): number[][] => points.map((point: IAutoMovieVector3): number[] => [point.x, point.z]);
// Twice the signed plan area, positive counter-clockwise in (x, z).
const area2 = (points: IAutoMovieVector3[]): number =>
  points.reduce((sum: number, point: IAutoMovieVector3, at: number): number => {
    const next: IAutoMovieVector3 = points[(at + 1) % points.length]!;
    return sum + point.x * next.z - next.x * point.z;
  }, 0);

const UNIT: IAutoMovieVector3[] = [p(0, 0), p(1, 0), p(1, 1), p(0, 1)];

describe("prepareClipConvexPlan", (): void => {
  test("keeps a subject inside the clip unchanged", (): void => {
    const inner: IAutoMovieVector3[] = [p(0.25, 0.25), p(0.75, 0.25), p(0.75, 0.75), p(0.25, 0.75)];
    assert.deepEqual(plan(prepareClipConvexPlan(UNIT)(inner)), plan(inner));
  });

  test("cuts an overlapping subject down to the shared quarter", (): void => {
    const clipped: IAutoMovieVector3[] = prepareClipConvexPlan(UNIT)([p(0.5, 0.5), p(1.5, 0.5), p(1.5, 1.5), p(0.5, 1.5)]);
    assert.equal(area2(clipped), 0.5);
    assert.ok(clipped.every((point: IAutoMovieVector3): boolean => point.x >= 0.5 && point.x <= 1 && point.z >= 0.5 && point.z <= 1 && point.y === 0));
  });

  test("cuts alike at any size", (): void => {
    for (const size of [2 ** -30, 2 ** 20]) {
      const at = (points: IAutoMovieVector3[]): IAutoMovieVector3[] =>
        points.map(({ x, z }: IAutoMovieVector3): IAutoMovieVector3 => p(x * size, z * size));
      const subject: IAutoMovieVector3[] = [p(0.5, 0.5), p(1.5, 0.5), p(1.5, 1.5), p(0.5, 1.5)];
      assert.deepEqual(
        plan(prepareClipConvexPlan(at(UNIT))(at(subject))),
        plan(at(prepareClipConvexPlan(UNIT)(subject))),
      );
    }
  });

  test("keeps a subject edge lying on the clip edge and drops a disjoint subject", (): void => {
    const touching: IAutoMovieVector3[] = [p(1, 0), p(2, 0), p(2, 1), p(1, 1)];
    assert.equal(area2(prepareClipConvexPlan(UNIT)(touching)), 0);
    assert.deepEqual(prepareClipConvexPlan(UNIT)([p(3, 3), p(4, 3), p(4, 4)]), []);
  });
});
