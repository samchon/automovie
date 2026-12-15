import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanArmShapeSkip } from "./prepareHumanArmShapeSkip";

type Obstacle = Parameters<typeof prepareHumanArmShapeSkip>[0][number];

test("distant groups bind their centres once and leave the first near group and tail in order", (): void => {
  for (const count of [35, 259]) {
    let reads: number = 0;
    const shapes: Obstacle[] = Array.from({ length: count }, (_: unknown, i: number): Obstacle => ({
      index: i,
      shape: {
        radius: 1 / 16,
        get centre(): IAutoMovieVector3 {
          ++reads;
          return { x: i === 15 ? 0 : 4, y: 0, z: 0 };
        },
      },
    }));
    const skip: ReturnType<typeof prepareHumanArmShapeSkip> = prepareHumanArmShapeSkip(shapes);
    assert.equal(reads, count - 3);
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (let pass: number = 0; pass < 3; ++pass) {
      const visited: number[] = [];
      for (let i: number = 0; i < count; ++i) {
        i = skip(i, origin, 1 / 8, 1 / 16);
        if (i !== count) visited.push(i);
      }
      assert.deepEqual(visited, [8, 9, 10, 11, 12, 13, 14, 15, count - 3, count - 2, count - 1]);
      assert.equal(skip(0, { ...origin, x: 4 }, 1 / 8, 1 / 16), 0);
      assert.equal(reads, count - 3);
    }
  }
});

test("a moving obstacle uses the original shape index and keeps all near-threshold witnesses", (): void => {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const axis of ["x", "y", "z"] as const)
    for (const sign of [-1, 1]) {
      const shapes: Obstacle[] = Array.from({ length: 8 }, (_: unknown, i: number): Obstacle => ({
        index: i + 12,
        shape: { radius: 1 / 4, centre: { ...origin, [axis]: sign } },
      }));
      const travel: Float64Array = new Float64Array(20);
      travel[19] = 1 / 4;
      const skip: ReturnType<typeof prepareHumanArmShapeSkip> = prepareHumanArmShapeSkip(shapes, travel);
      assert.equal(skip(0, origin, 1 / 4, 1 / 4), 8);
      assert.equal(skip(0, origin, 1 / 4, 1 / 4 + Number.EPSILON), 0);
      assert.equal(skip(0, origin, 1 / 4 + Number.EPSILON, 1 / 4), 0);
      travel[19] = 1;
      assert.equal(prepareHumanArmShapeSkip(shapes, travel)(0, origin, 0, 1 / 4), 0);
      assert.equal(skip(0, { ...origin, x: 1e160 }, 0, 1 / 4), 0);
    }
});
