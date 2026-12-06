import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { flatInteractionMeshPoints } from "./flatInteractionMeshPoints";
import { prepareInteractionMeshPoints } from "./prepareInteractionMeshPoints";

describe("prepareInteractionMeshPoints", () => {
  test("inverts the flat layout point by point", () => {
    const points: IAutoMovieVector3[] = [
      { x: 0.25, y: 1.5, z: -2 },
      { x: 4, y: 0, z: 0.125 },
      { x: -1, y: -1, z: 9 },
    ];
    assert.deepEqual(prepareInteractionMeshPoints(points.length)(flatInteractionMeshPoints(points)), points);
  });

  test("reads only the first n points of longer coordinates", () => {
    assert.deepEqual(prepareInteractionMeshPoints(1)(Float64Array.of(1, 2, 3, 4, 5, 6)), [{ x: 1, y: 2, z: 3 }]);
    assert.deepEqual(prepareInteractionMeshPoints(0)(Float64Array.of(1, 2, 3)), []);
  });
});
