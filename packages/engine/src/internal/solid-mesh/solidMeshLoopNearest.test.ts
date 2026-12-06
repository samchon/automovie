import type { IAutoMovieSolidMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshLoopNearest } from "./solidMeshLoopNearest";

const square: IAutoMovieSolidMesh.ILoop = { kind: "hole", vertices: [0, 1, 2, 3], chart: [[0, 0], [1, 0], [1, 1], [0, 1]] };

describe("solidMeshLoopNearest", () => {
  test("averages the chart distances of the points to the loop", () => {
    assert.equal(solidMeshLoopNearest(square, [[0.5, -1], [2, 0.5]], undefined), 1);
    assert.equal(solidMeshLoopNearest(square, [[0.5, 0.25], [0.5, 0.75], [3, 4]], undefined), (0.25 + 0.25 + Math.hypot(2, 3)) / 3);
  });
});
