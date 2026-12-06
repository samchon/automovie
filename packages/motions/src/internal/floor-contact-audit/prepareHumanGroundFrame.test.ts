import type {
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanGroundFrame } from "./prepareHumanGroundFrame";

describe("prepareHumanGroundFrame", (): void => {
  test("lays an unframed ground level at its height, or at zero", (): void => {
    assert.deepEqual(prepareHumanGroundFrame({ kind: "ground", height: 0.4 }), {
      position: { x: 0, y: 0.4, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    assert.deepEqual(prepareHumanGroundFrame({ kind: "ground" }).position, {
      x: 0,
      y: 0,
      z: 0,
    });
  });

  test("copies a declared frame, so a later change to it moves nothing", (): void => {
    const frame: IAutoMovieRigidTransform = {
      position: { x: 1, y: 0.2, z: -3 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    };
    const support: IAutoMovieMotionHumanContactWindowGround = {
      kind: "ground",
      height: 9,
      frame,
    };
    const snapshot: IAutoMovieRigidTransform = prepareHumanGroundFrame(support);
    assert.deepEqual(snapshot, frame);
    frame.position.y = 5;
    assert.equal(snapshot.position.y, 0.2);
  });
});
