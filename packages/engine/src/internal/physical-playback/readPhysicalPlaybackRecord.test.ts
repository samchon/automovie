import type { IAutoMoviePhysicalSegmentState } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { readPhysicalPlaybackRecord } from "./readPhysicalPlaybackRecord";

describe("readPhysicalPlaybackRecord", () => {
  const records: Float64Array = Float64Array.from(
    { length: 26 },
    (_: unknown, i: number): number => (i === 14 ? -0 : i),
  );

  it("maps the second record's thirteen fields to position, rotation, velocity and angular velocity", () => {
    const state: IAutoMoviePhysicalSegmentState = readPhysicalPlaybackRecord(
      records,
      1,
    );
    assert.deepEqual(state, {
      position: { x: 13, y: -0, z: 15 },
      rotation: { x: 16, y: 17, z: 18, w: 19 },
      velocity: { x: 20, y: 21, z: 22 },
      angularVelocity: { x: 23, y: 24, z: 25 },
    });
    assert.ok(Object.is(state.position.y, -0));
  });

  it("returns objects that share nothing between reads", () => {
    const a: IAutoMoviePhysicalSegmentState = readPhysicalPlaybackRecord(records, 0);
    const b: IAutoMoviePhysicalSegmentState = readPhysicalPlaybackRecord(records, 0);
    a.velocity.x = 99;
    assert.equal(b.velocity.x, 7);
    assert.equal(readPhysicalPlaybackRecord(records, 0).velocity.x, 7);
    assert.notEqual(a.rotation, b.rotation);
  });
});
