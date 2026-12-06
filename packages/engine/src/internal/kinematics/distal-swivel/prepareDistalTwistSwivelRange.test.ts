import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDistalTwistSwivelRange } from "./prepareDistalTwistSwivelRange";

const CIRCLE = {
  axis: { x: 1, y: 0, z: 0 },
  normal: { x: 0, y: 1, z: 0 },
  ahead: { x: 0, y: 0, z: 1 },
};

// The swivel's direction on the circle about +x: (0, sin s, cos s).
function along(degrees: number): IAutoMovieVector3 {
  return { x: 0, y: Math.sin((degrees * Math.PI) / 180), z: Math.cos((degrees * Math.PI) / 180) };
}

describe("prepareDistalTwistSwivelRange", () => {
  test("admits the wrapped interval of a symmetric twist range and breaks at its edges", () => {
    const range = prepareDistalTwistSwivelRange({ ...CIRCLE, range: [-30, 30] })(along);
    assert.deepEqual([0, 29, 331, 31, 329, 180].map(range.admits), [true, true, true, false, false, false]);
    for (const boundary of [30, 330]) assert.ok(range.breaks.some((value: number): boolean => Math.abs(value - boundary) <= 1e-9));
  });

  test("measures no miss inside a requested interval and a positive one outside", () => {
    const miss = prepareDistalTwistSwivelRange({ ...CIRCLE, range: [-30, 30] })(along).miss([-10, 10], 1);
    assert.equal(miss(0, 2), 0);
    assert.ok(miss(100, 102) > 0);
  });

  test("observes the clinical sign of a one-sided range", () => {
    const positive = prepareDistalTwistSwivelRange({ ...CIRCLE, range: [0, 30] })(along);
    assert.deepEqual([-20, 20, -45].map(positive.admits), [true, false, false]);
  });
});
