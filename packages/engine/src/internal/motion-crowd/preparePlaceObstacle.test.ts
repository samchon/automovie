import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPlaced } from "./IPlaced";
import { preparePlaceObstacle } from "./preparePlaceObstacle";

const SQUARE: readonly IAutoMovieVector3[] = [
  { x: -1, y: 0, z: -1 },
  { x: 1, y: 0, z: -1 },
  { x: 1, y: 0, z: 1 },
  { x: -1, y: 0, z: 1 },
];

/** A velocity that counts each read of its horizontal components. */
function countedVelocity(
  x: number,
  z: number,
): { velocity: IAutoMovieVector3; reads: () => number } {
  let reads: number = 0;
  return {
    velocity: {
      get x(): number {
        ++reads;
        return x;
      },
      y: 0,
      get z(): number {
        ++reads;
        return z;
      },
    },
    reads: (): number => reads,
  };
}

describe("preparePlaceObstacle", () => {
  test("gives a still placement a positive zero speed and velocity", () => {
    const placed: IPlaced = preparePlaceObstacle(2, 1 / 24)(SQUARE, undefined);

    assert.ok(Object.is(placed.speed, 0));
    assert.deepEqual(placed.velocity, { x: 0, y: 0, z: 0 });
  });

  test("binds a moving placement's speed once, on the first walker's demand", () => {
    const place = preparePlaceObstacle(2, 1 / 24);
    const { velocity, reads } = countedVelocity(3, -4);
    const placed: IPlaced = place(SQUARE, velocity);

    // An all-waiting evaluation reads no component.
    assert.equal(reads(), 0);
    const speeds: number[] = [0, 1, 2, 3].map((): number => placed.speed);

    // Four walkers share one horizontal norm: two component reads in all.
    assert.equal(reads(), 2);
    for (const speed of speeds)
      assert.ok(Object.is(speed, Math.hypot(3, -4)));
  });

  test("keeps each placement's speed with its own evaluation", () => {
    const place = preparePlaceObstacle(2, 1 / 24);
    const first = countedVelocity(0.3, 0.4);
    const second = countedVelocity(-6, 8);
    const a: IPlaced = place(SQUARE, first.velocity);
    const b: IPlaced = place(SQUARE, second.velocity);

    const read: number[] = [a.speed, b.speed, a.speed, b.speed];

    assert.deepEqual(read, [
      Math.hypot(0.3, 0.4),
      Math.hypot(-6, 8),
      Math.hypot(0.3, 0.4),
      Math.hypot(-6, 8),
    ]);
    assert.equal(first.reads(), 2);
    assert.equal(second.reads(), 2);
  });
});
