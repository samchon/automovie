import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";

test("one basis serves positions and normals without reading its columns again", (): void => {
  for (const scale of [1 / 1024, 1, 1024]) {
    let reads: number = 0;
    function column(...values: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      const result: AutoMovieVector3Tuple = [0, 0, 0];
      for (let i: number = 0; i < 3; ++i)
        Object.defineProperty(result, i, {
          get(): number {
            ++reads;
            return scale * values[i]!;
          },
        });
      return result;
    }
    const solve = AutoMovieGeometrySolidVector.prepareSolve3(
      column(2, 1, 0),
      column(0, 3, 1),
      column(1, 0, 4),
    );
    assert.ok(solve);
    assert.equal(reads, 9);
    const first: AutoMovieVector3Tuple = solve([5 * scale, 7 * scale, 14 * scale]);
    assert.deepEqual(solve([-5 * scale, 7 * scale, -scale]), [-2, 3, -1]);
    assert.deepEqual(first, [1, 2, 3]);
    assert.equal(reads, 9);
  }
});

test("the determinant decides whether any right-hand side can be solved", (): void => {
  for (const height of [0, 1e-15, 1e-13, -1e-13]) {
    const solve = AutoMovieGeometrySolidVector.prepareSolve3(
      [1, 0, 0],
      [0, 1, 0],
      [1, 0, height],
    );
    if (Math.abs(height) < 1e-13) assert.equal(solve, null);
    else {
      assert.ok(solve);
      assert.deepEqual(solve([2, 1, height]), [1, 1, 1]);
    }
  }
});

test("equilibrates mixed extreme column scales without determinant overflow or underflow", (): void => {
  const tiny: number = powerOfTwo(-600);
  const huge: number = powerOfTwo(600);
  const solve = AutoMovieGeometrySolidVector.prepareSolve3(
    [tiny, 0, 0],
    [0, huge, 0],
    [0, 0, huge],
  );
  assert.ok(solve);
  assert.deepEqual(solve([tiny, 2 * huge, -3 * huge]), [1, 2, -3]);

  // Well-scaled 2I with extreme right-hand side [MAX, 0, 0] must scale b instead of overflowing numerator.
  const solve2I = AutoMovieGeometrySolidVector.prepareSolve3(
    [2, 0, 0],
    [0, 2, 0],
    [0, 0, 2],
  );
  assert.ok(solve2I);
  assert.deepEqual(solve2I([Number.MAX_VALUE, 0, 0]), [Number.MAX_VALUE / 2, 0, 0]);
  // Independent component scaling preserves small second coordinate alongside MAX_VALUE.
  const solveI = AutoMovieGeometrySolidVector.prepareSolve3(
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  );
  assert.ok(solveI);
  assert.deepEqual(solveI([Number.MAX_VALUE, powerOfTwo(-60), 0]), [Number.MAX_VALUE, powerOfTwo(-60), 0]);
});
