import { nclose } from "@automovie/config";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanHand } from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";

test("prepares every digit's tip once and shapes each press from them without reading the body", async () => {
  const original: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let reads: number = 0;
  const body: IAutoMovieMotionHumanBody = {
    ...original,
    get skeleton(): IAutoMovieMotionHumanBody["skeleton"] {
      ++reads;
      return original.skeleton;
    },
    get surfaces(): IAutoMovieMotionHumanBody["surfaces"] {
      ++reads;
      return original.surfaces;
    },
    get poseResolution(): IAutoMovieMotionHumanBody["poseResolution"] {
      ++reads;
      return original.poseResolution;
    },
    get colliders(): IAutoMovieMotionHumanBody["colliders"] {
      ++reads;
      return original.colliders;
    },
    get rest(): IAutoMovieMotionHumanBody["rest"] {
      ++reads;
      return original.rest;
    },
    get topology(): IAutoMovieMotionHumanBody["topology"] {
      ++reads;
      return original.topology;
    },
  };
  const hover: number = 0.012;
  const shape = AutoMovieMotionHumanHand.preparePressShape(body, { side: "right", hover });
  assert.ok(reads > 0);
  const prepared: number = reads;
  const normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const point: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.3 };
  const presses: IAutoMovieMotionHumanHand.IShapedPress[] = [];
  for (const digit of ["indexTip", "middleTip", "thumbTip"] as const)
    for (const degrees of [0, 30, -45, 90])
      for (const lift of [0.02, 0.06, 1])
        presses.push({
          digit,
          point,
          normal,
          wrist: {
            point: AutoMovieCoreVector3.addScaled(point, normal, lift),
            rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(degrees),
          },
        });
  for (const press of [...presses, ...[...presses].reverse()]) {
    const shaped = shape(press);
    // A lifted digit's goal sits exactly the hover height above the pressed
    // plane, read in the hand's frame.
    const up: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(press.wrist.rotation),
      press.normal,
    );
    const clearance: number = AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.subtract(press.wrist.point, press.point),
      press.normal,
    );
    for (const goal of Object.values(shaped.lifted)) {
      assert.equal(goal!.on, "rightHand");
      assert.ok(nclose(clearance + AutoMovieCoreVector3.dot(goal!.point, up), hover, 1e-12));
    }
    // A wrist a metre above the plane leaves every digit clear of it.
    if (clearance > 0.5) assert.deepEqual(shaped.lifted, {});
  }
  assert.equal(reads, prepared);
});
