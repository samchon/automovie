import type { IAutoMovieSolidMesh, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshLoopKeeps } from "./solidMeshLoopKeeps";

const loop = (kind: IAutoMovieSolidMesh.ILoop["kind"]): IAutoMovieSolidMesh.ILoop => ({ kind, vertices: [0, 1, 2, 3], chart: [[0, 0], [1, 0], [1, 1], [0, 1]] });
const jet: IAutoMovieSolidSurface.IJet = { p: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] };

describe("solidMeshLoopKeeps", () => {
  test("keeps a point on the kept side that clears the margin", () => {
    // A hole keeps its outside, an island its inside.
    assert.equal(solidMeshLoopKeeps(loop("hole"), 2, 0.5, jet, 0.5, undefined), true);
    assert.equal(solidMeshLoopKeeps(loop("hole"), 0.5, 0.5, jet, 0.1, undefined), false);
    assert.equal(solidMeshLoopKeeps(loop("island"), 0.5, 0.5, jet, 0.5, undefined), true);
    assert.equal(solidMeshLoopKeeps(loop("island"), 2, 0.5, jet, 0.1, undefined), false);
  });

  test("drops a kept point within the margin of the loop", () => {
    assert.equal(solidMeshLoopKeeps(loop("hole"), 1.2, 0.5, jet, 0.25, undefined), false);
    assert.equal(solidMeshLoopKeeps(loop("island"), 0.5, 0.9, jet, 0.2, undefined), false);
  });
});
