import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { displayedFrame } from "./displayedFrame";

describe("displayedFrame", () => {
  const entry = (
    root: { translation: { x: number; y: number; z: number }; rotation: { x: number; y: number; z: number; w: number } } | null,
  ): Pick<IAutoMovieMotionHumanActionContext, "entry"> =>
    ({
      entry: {
        pose: { joints: [], root },
        posture: {
          root: { x: 9, y: 9, z: 9 },
          yaw: 11,
          pitch: 12,
          roll: 13,
          joints: { spine: [1, 2, 3] },
          limbs: {},
        },
      },
    }) as unknown as Pick<IAutoMovieMotionHumanActionContext, "entry">;

  test("reads the posture's frame when the pose has no root", () => {
    assert.deepEqual(displayedFrame(entry(null)), {
      root: { x: 9, y: 9, z: 9 },
      yaw: 11,
      pitch: 12,
      roll: 13,
    });
  });

  test("reads the displayed root's translation and heading over the posture's", () => {
    // A quarter turn about world Y.
    const half: number = Math.SQRT1_2;
    const frame = displayedFrame(
      entry({ translation: { x: 1, y: 0.9, z: -2 }, rotation: { x: 0, y: half, z: 0, w: half } }),
    );
    assert.deepEqual(frame.root, { x: 1, y: 0.9, z: -2 });
    assert.ok(Math.abs(Math.abs(frame.yaw) - 90) < 1e-9);
    assert.ok(Math.abs(frame.pitch) < 1e-9);
    assert.ok(Math.abs(frame.roll) < 1e-9);
  });

  test("copies no joint", () => {
    assert.equal("joints" in displayedFrame(entry(null)), false);
  });
});
