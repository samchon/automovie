import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { copyFrame } from "./copyFrame";

describe("copyFrame", () => {
  test("returns an equal frame that later edits of either side leave apart", () => {
    const sample: IAutoMovieMotionFrameSample = {
      transform: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      velocity: { x: 4, y: 5, z: 6 },
      angularVelocity: { x: 7, y: 8, z: 9 },
      acceleration: { x: 10, y: 11, z: 12 },
    };
    const copy: IAutoMovieMotionFrameSample = copyFrame(sample);
    assert.deepEqual(copy, sample);
    copy.transform.position.x = -1;
    copy.transform.rotation.w = 0;
    copy.velocity.x = -1;
    copy.angularVelocity.x = -1;
    copy.acceleration.x = -1;
    assert.deepEqual(sample.transform.position, { x: 1, y: 2, z: 3 });
    assert.equal(sample.transform.rotation.w, 1);
    assert.equal(sample.velocity.x, 4);
    assert.equal(sample.angularVelocity.x, 7);
    assert.equal(sample.acceleration.x, 10);
  });
});
