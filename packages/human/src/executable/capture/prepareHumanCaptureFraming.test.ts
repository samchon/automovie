import type { IAutoMovieRigPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindHumanTube } from "../../internal/test/skin-rig/bindHumanTube";
import { createHumanCaptureTubeFigure } from "../../internal/test/skin-rig/createHumanCaptureTubeFigure";
import type { IHumanCaptureFigure } from "./IHumanCaptureFigure";
import { prepareHumanCaptureFraming } from "./prepareHumanCaptureFraming";
import { prepareHumanCapturePoses } from "./prepareHumanCapturePoses";

test("framing reads each pose once for all whole-body corners and refreshes an edited close-up", (): void => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(bindHumanTube(false).skin);
  try {
    const pose = prepareHumanCapturePoses(figure.prepared, figure.touch);
    const seated: IAutoMovieRigPose = pose("seated").pose;
    const neutral: IAutoMovieRigPose = pose("neutral").pose;
    let current: IAutoMovieRigPose = seated;
    let reads: number = 0;
    const counted: IAutoMovieRigPose = {
      root: null,
      get values(): IAutoMovieRigPose["values"] {
        ++reads;
        return current.values;
      },
    };
    const region = { name: "knee", joints: ["rightLowerLeg"], from: ["front"] };
    const single = prepareHumanCaptureFraming(figure, [counted]);
    const one: number = reads;
    assert.ok(one > 0);
    const knee = single.read(region, counted);
    assert.equal(reads, 2 * one);
    const repeated = prepareHumanCaptureFraming(figure, [counted, counted]);
    assert.equal(reads, 4 * one);
    assert.equal(single.radius, repeated.radius);
    assert.deepEqual(single.read("body", counted), repeated.read("body", seated));
    assert.equal(reads, 4 * one);
    current = neutral;
    const now = single.read(region, counted);
    assert.notDeepEqual(now.centre, knee.centre);
    assert.deepEqual(now, single.read(region, neutral));
  } finally {
    figure.dispose();
  }
});
