import type { IAutoMovieQuaternion } from "@automovie/interface";

import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readHumanObjectSeatTilt } from "./readHumanObjectSeatTilt";

/** A turn of `angle` radians about a unit axis. */
function turn(axis: "x" | "y" | "z", angle: number): IAutoMovieQuaternion {
  const s: number = Math.sin(angle / 2);
  return {
    x: axis === "x" ? s : 0,
    y: axis === "y" ? s : 0,
    z: axis === "z" ? s : 0,
    w: Math.cos(angle / 2),
  };
}

describe("readHumanObjectSeatTilt", () => {
  test("reads no tilt from a level seat, whatever its heading", () => {
    assert.deepEqual(readHumanObjectSeatTilt({ x: 0, y: 0, z: 0, w: 1 }), {});
    assert.deepEqual(readHumanObjectSeatTilt(turn("y", 1.2)), {});
  });

  test("reads a tilted seat's pitch and roll as a posture's", () => {
    for (const rotation of [turn("x", 0.3), turn("z", -0.2)]) {
      const angles: ReturnType<typeof humanPostureHeadingAngles> =
        humanPostureHeadingAngles(rotation);
      assert.deepEqual(readHumanObjectSeatTilt(rotation), {
        pitch: angles.pitch,
        roll: angles.roll,
      });
    }
  });
});
