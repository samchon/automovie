import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSlackEquineHarness } from "./prepareSlackEquineHarness";

describe("prepareSlackEquineHarness", (): void => {
  test("hangs a parabola between the ends, its middle the sag below the chord", (): void => {
    const points: IAutoMovieVector3[] = prepareSlackEquineHarness(0.1, 5)(
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0.5, z: 2 },
    );
    // At u = 1/4, 1/2 and 3/4 the drop is 4 · 0.1 · u (1 − u).
    const expected: readonly IAutoMovieVector3[] = [
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0.8, z: 0.5 },
      { x: 0, y: 0.65, z: 1 },
      { x: 0, y: 0.55, z: 1.5 },
      { x: 0, y: 0.5, z: 2 },
    ];
    assert.equal(points.length, expected.length);
    for (const [k, point] of points.entries()) {
      const want: IAutoMovieVector3 | undefined = expected[k];
      if (want === undefined) return assert.fail(`no point ${k}`);
      assert.ok(
        Math.hypot(point.x - want.x, point.y - want.y, point.z - want.z) <
          1e-15,
        `point ${k}`,
      );
    }
  });

  test("lays a taut line without sag", (): void => {
    const points: IAutoMovieVector3[] = prepareSlackEquineHarness(0, 3)(
      { x: -1, y: 0, z: 0 },
      { x: 1, y: 2, z: 0 },
    );
    assert.deepEqual(points, [
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 2, z: 0 },
    ]);
  });
});
