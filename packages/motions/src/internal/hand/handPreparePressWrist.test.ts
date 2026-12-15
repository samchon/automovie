import { vclose } from "@automovie/config";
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
import { requireMotionValue } from "../test/motions/requireMotionValue";

test("prepares the turned hand's digits once and places each press's wrist without reading the body", async () => {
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
    get rest(): IAutoMovieMotionHumanBody["rest"] {
      ++reads;
      return original.rest;
    },
    get topology(): IAutoMovieMotionHumanBody["topology"] {
      ++reads;
      return original.topology;
    },
  };
  const wristOf = AutoMovieMotionHumanHand.preparePressWrist(body, {
    side: "right",
    rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(20),
    hover: 0.01,
  });
  const prepared: number = reads;
  const normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const origin: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.3 };
  for (const digit of ["indexTip", "middleTip", "ringTip"] as const) {
    const press = (point: IAutoMovieVector3, travel: number): IAutoMovieMotionHumanHand.ISitePress =>
      ({ digit, point, normal, travel });
    const at: IAutoMovieVector3 = requireMotionValue(wristOf(press(origin, 0.004)));
    // The wrist is placed relative to the site, so moving the site moves it
    // alike, whatever the order of the presses.
    for (const shift of [{ x: 0.2, y: 0, z: 0 }, { x: 0, y: -0.1, z: 0.05 }, { x: -0.3, y: 0.2, z: 0.1 }]) {
      const moved: IAutoMovieVector3 = requireMotionValue(
        wristOf(press(AutoMovieCoreVector3.add(origin, shift), 0.004)),
      );
      assert.ok(vclose(moved, AutoMovieCoreVector3.add(at, shift), 1e-12));
    }
    assert.ok(vclose(requireMotionValue(wristOf(press(origin, 0.004))), at, 1e-12));
    // A deeper key lowers the swing, so its wrist differs.
    const deeper: IAutoMovieVector3 = requireMotionValue(wristOf(press(origin, 0.008)));
    assert.ok(AutoMovieCoreVector3.distance(deeper, at) > 0);
  }
  assert.equal(reads, prepared);
});
