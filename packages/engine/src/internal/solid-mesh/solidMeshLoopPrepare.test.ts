import type { IAutoMovieSolidMesh, IAutoMovieSolidMeshLoop, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshLoopKeeps } from "./solidMeshLoopKeeps";
import { solidMeshLoopPrepare } from "./solidMeshLoopPrepare";

function jet(shear: number): IAutoMovieSolidSurface.IJet {
  return { p: [0, 0, 0], u: [1, 0, 0], v: [shear, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] };
}

const HOLE: IAutoMovieSolidMesh.ILoop = { kind: "hole", vertices: [0, 1, 2, 3], chart: [[1, 1], [2, 1], [2, 2], [1, 2]] };
const SEAM: IAutoMovieSolidMesh.ILoop = { kind: "hole", vertices: [0, 1, 2, 3], chart: [[4, 5.5], [5, 5.5], [5, 0.5], [4, 0.5]] };

describe("solidMeshLoopPrepare", (): void => {
  test("the prepared classifier agrees with the per-loop reading on a grid", (): void => {
    for (const period of [undefined, 6] as (number | undefined)[]) {
      const classify: IAutoMovieSolidMeshLoop.Classifier = solidMeshLoopPrepare([HOLE, SEAM], period);
      for (const shear of [0, 0.5])
        for (let i: number = 0; i <= 24; ++i)
          for (let j: number = 0; j <= 24; ++j) {
            const u: number = 0.25 * i;
            const v: number = 0.25 * j;
            for (const margin of [0, 0.1, 0.3]) {
              const expected: boolean = [HOLE, SEAM].every((loop: IAutoMovieSolidMesh.ILoop): boolean =>
                solidMeshLoopKeeps(loop, u, v, jet(shear), margin, period),
              );
              assert.equal(classify(u, v, jet(shear), margin), expected, `period ${period}, shear ${shear}, (${u}, ${v}), margin ${margin}`);
            }
          }
    }
  });

  test("a margin rejects points near the loop on either side", (): void => {
    const classify: IAutoMovieSolidMeshLoop.Classifier = solidMeshLoopPrepare([HOLE], undefined);
    assert.notEqual(classify(1.5, 1.5, jet(0), 0), classify(3.5, 3.5, jet(0), 0));
    assert.equal(classify(2.05, 1.5, jet(0), 0.1), false);
    assert.equal(classify(1.95, 1.5, jet(0), 0.1), false);
    assert.equal(classify(2.2, 1.5, jet(0), 0.1), classify(3.5, 3.5, jet(0), 0));
  });

  test("a nonpositive period falls back to the per-loop reading", (): void => {
    const classify: IAutoMovieSolidMeshLoop.Classifier = solidMeshLoopPrepare([HOLE], 0);
    for (const [u, v] of [[1.5, 1.5], [3, 3], [2.05, 1.5]] as [number, number][])
      assert.equal(classify(u, v, jet(0), 0.1), solidMeshLoopKeeps(HOLE, u, v, jet(0), 0.1, 0));
  });
});
