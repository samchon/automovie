import { vclose } from "@automovie/config";
import {
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanHandMovingTarget } from "./prepareHumanHandMovingTarget";

test("an articulated grip follows the handle radius at both wrists", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const point: IAutoMovieVector3 = { x: 0.2, y: 1, z: 0.4 };
  for (const side of ["right", "left"] as const) {
    const socket: IAutoMovieHumanoidSurfaces.IFrame =
      side === "right" ? body.surfaces.sockets.gripRight : body.surfaces.sockets.gripLeft;
    const original: IAutoMovieVector3 = { ...socket.point };
    for (const radius of [0.01, 0.02, 0.035, 0.025, undefined]) {
      const read: ReturnType<typeof prepareHumanHandMovingTarget> =
        prepareHumanHandMovingTarget(body, side, { surface: "grip" }, radius);
      // The stock socket lies 25 mm beyond the middle knuckle's skin.
      const local: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        original, socket.normal, (radius ?? 0.025) - 0.025,
      );
      for (const normal of [{ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }]) {
        const wrist: IAutoMovieMotionHumanHand.IWrist = read.wrist(pose, { point, normal });
        const shown: IAutoMovieVector3 = AutoMovieCoreVector3.add(
          wrist.point, AutoMovieCoreQuaternion.rotateVector(wrist.rotation, local),
        );
        assert(vclose(shown, point, 32 * Number.EPSILON));
        assert.deepEqual(read.target(pose, { point, normal }).offset, local);
        assert.deepEqual(read.frame(pose, normal).place(point), wrist);
      }
      assert.deepEqual(socket.point, original);
    }
  }
});

test("the entire grip axis clears the palm and the nearest point bears on it", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const site: { point: IAutoMovieVector3; normal: IAutoMovieVector3 } = {
    point: { x: 0.1, y: 1, z: 0.3 },
    normal: { x: 0, y: 1, z: 0 },
  };
  for (const side of ["left", "right"] as const) {
    const socket: IAutoMovieHumanoidSurfaces.IFrame =
      side === "right" ? body.surfaces.sockets.gripRight : body.surfaces.sockets.gripLeft;
    const read: ReturnType<typeof prepareHumanHandMovingTarget> =
      prepareHumanHandMovingTarget(body, side, { surface: "grip" }, 0.01, 0.12);
    const middle: IAutoMovieVector3 = read.target(pose, site).offset!;
    const a: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(middle, socket.forward!, -0.06);
    const b: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(middle, socket.forward!, 0.06);
    let gap: number = Infinity;
    for (const segment of body.colliders.segments)
      if (segment.bone === socket.bone)
        for (const shape of segment.shapes)
          gap = Math.min(gap, AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape)({
            position: segment.offset,
            rotation: segment.rotation,
          })(a, b));
    assert(Math.abs(gap - 0.01) <= 32 * Number.EPSILON, String(gap));
    const wrist: IAutoMovieMotionHumanHand.IWrist = read.wrist(pose, site);
    assert(vclose(AutoMovieCoreVector3.add(
      wrist.point, AutoMovieCoreQuaternion.rotateVector(wrist.rotation, middle),
    ), site.point, 32 * Number.EPSILON));
  }
});
