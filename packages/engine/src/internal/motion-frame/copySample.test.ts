import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { copySample } from "./copySample";

describe("copySample", () => {
  test("copies every vector and the transform without sharing a record", () => {
    const source: IAutoMovieMotionFrameSample = {
      transform: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      velocity: { x: 4, y: 0, z: 0 },
      angularVelocity: { x: 0, y: 5, z: 0 },
      acceleration: { x: 0, y: 0, z: 6 },
    };
    const copy: IAutoMovieMotionFrameSample = copySample(source);
    assert.deepEqual(copy, source);
    copy.velocity.x = 0;
    copy.angularVelocity.y = 0;
    copy.acceleration.z = 0;
    copy.transform.position.x = 0;
    assert.deepEqual(source.velocity, { x: 4, y: 0, z: 0 });
    assert.deepEqual(source.angularVelocity, { x: 0, y: 5, z: 0 });
    assert.deepEqual(source.acceleration, { x: 0, y: 0, z: 6 });
    assert.equal(source.transform.position.x, 1);
  });
});
