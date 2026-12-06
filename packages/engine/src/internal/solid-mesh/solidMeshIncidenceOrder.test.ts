import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshIncidenceOrder } from "./solidMeshIncidenceOrder";

describe("solidMeshIncidenceOrder", () => {
  test("sorts directions counterclockwise from the positive u axis", () => {
    const origin: AutoMovieVector2Tuple = [2, -1];
    const ccw: AutoMovieVector2Tuple[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    const around: AutoMovieVector2Tuple[] = ccw.map(([x, y]: AutoMovieVector2Tuple): AutoMovieVector2Tuple => [origin[0] + 3 * x, origin[1] + 3 * y]);
    const shuffled: AutoMovieVector2Tuple[] = [5, 2, 7, 0, 3, 6, 1, 4].map((k: number): AutoMovieVector2Tuple => around[k]!);
    shuffled.sort((a: AutoMovieVector2Tuple, b: AutoMovieVector2Tuple): number => solidMeshIncidenceOrder(origin, a, b));
    assert.deepEqual(shuffled, around);
  });

  test("ties directions that coincide", () => {
    assert.equal(solidMeshIncidenceOrder([0, 0], [1, 1], [2, 2]) + 0, 0);
    assert.equal(solidMeshIncidenceOrder([0, 0], [3, 0], [1, 0]) + 0, 0);
  });
});
