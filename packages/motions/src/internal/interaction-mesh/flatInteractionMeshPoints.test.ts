import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { flatInteractionMeshPoints } from "./flatInteractionMeshPoints";

describe("flatInteractionMeshPoints", () => {
  test("round-trips every point through its three consecutive slots", () => {
    const points: IAutoMovieVector3[] = [
      { x: 1, y: 2, z: 3 },
      { x: -0.5, y: 0, z: 7.25 },
    ];
    const flat: Float64Array = flatInteractionMeshPoints(points);
    assert.equal(flat.length, 3 * points.length);
    const back: IAutoMovieVector3[] = points.map((_: IAutoMovieVector3, i: number) => ({
      x: flat[3 * i]!,
      y: flat[3 * i + 1]!,
      z: flat[3 * i + 2]!,
    }));
    assert.deepEqual(back, points);
  });

  test("gives an empty array for no points", () => {
    assert.equal(flatInteractionMeshPoints([]).length, 0);
  });
});
