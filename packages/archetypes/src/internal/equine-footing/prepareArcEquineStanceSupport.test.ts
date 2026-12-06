import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareArcEquineStanceSupport } from "./prepareArcEquineStanceSupport";

describe("prepareArcEquineStanceSupport", (): void => {
  const from: IAutoMovieVector3 = { x: 0, y: 0.25, z: 0 };
  const to: IAutoMovieVector3 = { x: 0.5, y: 0.25, z: 1 };
  const arc: (share: number) => IAutoMovieVector3 =
    prepareArcEquineStanceSupport(from, to, 0.125);

  test("starts and ends on its anchors", (): void => {
    assert.deepEqual(arc(0), from);
    const end: IAutoMovieVector3 = arc(1);
    assert.equal(end.x, to.x);
    assert.equal(end.z, to.z);
    // sin(π) leaves ~1.5e-17 of the lift.
    assert.ok(Math.abs(end.y - to.y) < 1e-16);
  });

  test("peaks its full lift halfway along the straight line", (): void => {
    assert.deepEqual(arc(0.5), { x: 0.25, y: 0.375, z: 0.5 });
  });

  test("rises by the half sine of the share", (): void => {
    const point: IAutoMovieVector3 = arc(0.25);
    assert.equal(point.x, 0.125);
    assert.equal(point.z, 0.25);
    assert.ok(Math.abs(point.y - (0.25 + 0.125 * Math.SQRT1_2)) < 1e-15);
  });
});
