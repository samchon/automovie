import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-9;
}

describe("writeLyingOrientation", () => {
  test("lays the long axis level along the heading, the head toward -Z at no yaw", () => {
    for (const yaw of [0, 90, -60]) {
      const rotation = AutoMovieMotionHumanPose.heading(
        AutoMovieMotionHumanPose.lying({ yaw, turn: 30 }),
      );
      const head: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
      const r: number = (yaw * Math.PI) / 180;
      assert.ok(near(head, { x: -Math.sin(r), y: 0, z: -Math.cos(r) }), `${yaw}`);
    }
  });

  test("faces the chest up on the back, down on the front and sideways on a side", () => {
    for (const [turn, up] of [[0, 1], [180, -1], [90, 0], [-90, 0]] as const) {
      const rotation = AutoMovieMotionHumanPose.heading(
        AutoMovieMotionHumanPose.lying({ yaw: 25, turn }),
      );
      const chest: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
      assert.ok(Math.abs(chest.y - up) <= 1e-9, `${turn}`);
    }
  });
});
