import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solveQuadrupedSupportPlane } from "./solveQuadrupedSupportPlane";

describe("Quadruped support plane", (): void => {
  test("flattens the ankle goal once and returns the solved joints in world space", (): void => {
    const root: IAutoMovieVector3 = { x: 0, y: 2, z: 0 };
    const ankle: IAutoMovieVector3 = { x: 1, y: 0, z: 0.5 };
    const span: number = Math.sqrt(5);
    const targets: IAutoMovieVector3[] = [];
    const solved: IAutoMovieVector3[] = solveQuadrupedSupportPlane(
      root,
      ankle,
      (target: IAutoMovieVector3): IAutoMovieVector3[] => {
        targets.push(target);
        return [
          { x: 0, y: 2, z: 7 },
          { x: 0, y: 2 - span / 2, z: 8 },
          { x: 0, y: 2 - span, z: 9 },
        ];
      },
    );

    assert.equal(targets.length, 1);
    near(targets[0]!, { x: 0, y: 2 - span, z: 0.5 });
    assert.equal(solved.length, 3);
    near(solved[0]!, { x: 0, y: 2, z: 7 });
    near(solved[1]!, { x: 0.5, y: 1, z: 8 });
    assert.deepEqual(solved[2], ankle);
  });

  test("refuses a support plane whose root and ankle coincide", (): void => {
    const root: IAutoMovieVector3 = { x: 0, y: 2, z: 0 };
    assert.throws(() => solveQuadrupedSupportPlane(root, root, () => []));
  });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 16 * Number.EPSILON);
}
