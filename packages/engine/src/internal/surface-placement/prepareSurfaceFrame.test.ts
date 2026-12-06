import type { IAutoMoviePreparedSurfaceFrame, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSurfaceFrame } from "./prepareSurfaceFrame";

const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const TRIANGLE: IAutoMovieVector3[] = [v(0, 0, 0), v(3, 0, 0), v(0, 3, 0)];
const plain = (point: Readonly<IAutoMovieVector3>): number[] => [point.x + 0, point.y + 0, point.z + 0];

describe("prepareSurfaceFrame", (): void => {
  test("frames three points at their centroid along the first edge and the right-hand normal", (): void => {
    const prepared: IAutoMoviePreparedSurfaceFrame = prepareSurfaceFrame(TRIANGLE);
    assert.deepEqual(plain(prepared.frame.origin), [1, 1, 0]);
    assert.deepEqual(plain(prepared.frame.forward), [1, 0, 0]);
    assert.deepEqual(plain(prepared.frame.normal), [0, 0, 1]);
    assert.deepEqual(prepared.offsets.map(plain), [[-1, -1, 0], [2, -1, 0], [-1, 2, 0]]);
  });

  test("flips the normal, and with it the side axis, to agree with a reference normal", (): void => {
    const prepared: IAutoMoviePreparedSurfaceFrame = prepareSurfaceFrame(TRIANGLE, v(0, 0, -5));
    assert.deepEqual(plain(prepared.frame.normal), [0, 0, -1]);
    assert.deepEqual(plain(prepared.frame.forward), [1, 0, 0]);
    assert.deepEqual(prepared.offsets.map(plain), [[-1, 1, 0], [2, 1, 0], [-1, -2, 0]]);
  });

  test("refuses other than three points, a zero or perpendicular reference and overflowing differences", (): void => {
    assert.throws(() => prepareSurfaceFrame(TRIANGLE.slice(0, 2)), /^Error: Surface preparation requires exactly three points\.$/);
    assert.throws(() => prepareSurfaceFrame(TRIANGLE, v(0, 0, 0)), /^Error: Surface reference normal must be nonzero\.$/);
    assert.throws(() => prepareSurfaceFrame(TRIANGLE, v(1, 0, 0)), /^Error: Surface reference normal cannot select a normal sign\.$/);
    assert.throws(() => prepareSurfaceFrame([v(-1e308, 0, 0), v(1e308, 0, 0), v(0, 1, 0)]), /^Error: Surface point differences overflow\.$/);
  });
});
