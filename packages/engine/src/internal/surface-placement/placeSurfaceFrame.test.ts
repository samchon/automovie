import type { IAutoMoviePreparedSurfaceFrame, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeSurfaceFrame } from "./placeSurfaceFrame";

const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const plain = (point: IAutoMovieVector3): number[] => [point.x + 0, point.y + 0, point.z + 0];

// The triangle (0, 0, 0), (3, 0, 0), (0, 3, 0) prepared about its centroid (1, 1, 0).
const PREPARED: IAutoMoviePreparedSurfaceFrame = {
  frame: { origin: v(1, 1, 0), forward: v(1, 0, 0), normal: v(0, 0, 1) },
  offsets: [v(-1, -1, 0), v(2, -1, 0), v(-1, 2, 0)],
};

describe("placeSurfaceFrame", (): void => {
  test("returns the prepared points on their own frame", (): void => {
    assert.deepEqual(placeSurfaceFrame(PREPARED, PREPARED.frame).map(plain), [[0, 0, 0], [3, 0, 0], [0, 3, 0]]);
  });

  test("places the offsets on a moved and turned frame", (): void => {
    // Forward +y turns the side axis to -x.
    const placed = placeSurfaceFrame(PREPARED, { origin: v(10, 0, 0), forward: v(0, 2, 0), normal: v(0, 0, 3) });
    assert.deepEqual(placed.map(plain), [[11, -1, 0], [11, 2, 0], [8, -1, 0]]);
  });

  test("refuses a placement past binary64", (): void => {
    assert.throws(
      () => placeSurfaceFrame({ ...PREPARED, offsets: [v(1e308, 0, 0), v(0, 0, 0), v(0, 0, 0)] }, { origin: v(1e308, 0, 0), forward: v(1, 0, 0), normal: v(0, 0, 1) }),
      /^Error: Surface placement overflows its coordinates\.$/,
    );
  });
});
