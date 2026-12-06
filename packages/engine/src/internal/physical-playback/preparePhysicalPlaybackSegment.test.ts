import type { IAutoMoviePhysicalSegmentState } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalPlaybackSegment } from "./preparePhysicalPlaybackSegment";

describe("preparePhysicalPlaybackSegment", () => {
  const a: IAutoMoviePhysicalSegmentState = {
    position: { x: 0, y: 0, z: -0 },
    velocity: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    angularVelocity: { x: 0, y: 0, z: 0 },
  };
  // From rest at 0 to 4 at speed 8 in one second: the Hermite cubic is
  // 4 u^2, so at u = 0.5 it is 1 with speed 4; the chord there is 2.
  const b: IAutoMoviePhysicalSegmentState = {
    ...a,
    position: { x: 4, y: 0, z: -0 },
    velocity: { x: 8, y: 0, z: 0 },
  };
  const prepare = preparePhysicalPlaybackSegment(1);

  it("reads the cubic Hermite midpoint and its speed", () => {
    const cubic = prepare(a, b, false);
    assert.equal(cubic(0.5).position.x, 1);
    assert.equal(cubic(0.5).velocity.x, 4);
  });

  it("reads the chord across a contact or impulse", () => {
    assert.equal(prepare(a, b, true)(0.5).position.x, 2);
    assert.equal(prepare(a, b, true)(0.5).velocity.x, 4);
  });

  it("returns detached copies of a cached instant and a held record", () => {
    for (const value of [prepare(a, b, false)(0), prepare(a, a, false)(0.5)]) {
      assert.deepEqual(value, a);
      assert.notEqual(value.position, a.position);
      assert.ok(Object.is(value.position.z, -0));
    }
  });
});
