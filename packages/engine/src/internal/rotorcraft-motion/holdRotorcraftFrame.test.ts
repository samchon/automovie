import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { holdRotorcraftFrame } from "./holdRotorcraftFrame";

describe("holdRotorcraftFrame", (): void => {
  test("keeps the pose and zeroes every rate, in fresh objects", (): void => {
    const frame: IAutoMovieMotionFrameSample = {
      transform: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
      velocity: { x: 4, y: 5, z: 6 },
      angularVelocity: { x: 7, y: 8, z: 9 },
      acceleration: { x: 1, y: 1, z: 1 },
    };
    const held = holdRotorcraftFrame(frame);
    assert.deepEqual(held, {
      transform: frame.transform,
      velocity: { x: 0, y: 0, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
    });
    assert.notEqual(held.transform.position, frame.transform.position);
  });
});
