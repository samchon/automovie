import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidMeshLoopKeeps } from "./solidMeshLoopKeeps";
import { solidMeshLoopPrepare } from "./solidMeshLoopPrepare";
import type { IAutoMovieSolidMeshLoop } from "../../geometry/solid/IAutoMovieSolidMeshLoop";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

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

  test("hoists loop state preparation out of the returned classifier with zero input chart reads per query", (): void => {
    const rawChart: [number, number][] = [
      [1, 1],
      [2, 1],
      [2, 2],
      [1, 2],
    ];
    let chartReads: number = 0;
    const countedChart: [number, number][] = new Proxy<[number, number][]>(
      rawChart,
      {
        get(target: [number, number][], prop: string | symbol): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) chartReads += 1;
          return Reflect.get(target, prop);
        },
      },
    );
    const classify: IAutoMovieSolidMeshLoop.Classifier = solidMeshLoopPrepare(
      [{ kind: "hole", vertices: [0, 1, 2, 3], chart: countedChart }],
      6,
    );
    assert.ok(chartReads > 0);
    chartReads = 0;
    const sampleJet: IAutoMovieSolidSurface.IJet = jet(0.25);
    for (let i: number = 0; i < 50; ++i) {
      classify(0.5 + 0.08 * i, 0.25 + 0.06 * i, sampleJet, 0.1);
    }
    assert.equal(chartReads, 0);
  });
});
