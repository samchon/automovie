import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { copyOrbitalFrame } from "./copyOrbitalFrame";

describe("copyOrbitalFrame", () => {
  test("returns equal channels that share no record with the source", () => {
    const sample: IAutoMovieMotionFrameSample = {
      transform: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 } },
      velocity: { x: 4, y: 5, z: 6 },
      angularVelocity: { x: 7, y: 8, z: 9 },
      acceleration: { x: -1, y: -2, z: -3 },
    };
    const copy: IAutoMovieMotionFrameSample = copyOrbitalFrame(sample);
    assert.deepEqual(copy, sample);
    copy.transform.position.x = 0;
    copy.transform.rotation.w = 0;
    copy.velocity.x = 0;
    copy.angularVelocity.x = 0;
    copy.acceleration.x = 0;
    assert.deepEqual(copyOrbitalFrame(sample), { ...sample });
    assert.equal(sample.transform.position.x, 1);
    assert.equal(sample.transform.rotation.w, 0.8);
  });
});
