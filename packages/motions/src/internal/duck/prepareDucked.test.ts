import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { duckPrepareBowed } from "./duckPrepareBowed";
import { prepareDucked } from "./prepareDucked";

describe("prepareDucked", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const ducked = prepareDucked(body, standing);
  const hipsHeight = (posture: IAutoMovieMotionHumanPosture): number =>
    AutoMovieCoreVector3.add(
      posture.root,
      AutoMovieCoreQuaternion.rotateVector(humanPostureHeading(posture), body.rest[AutoMovieCoreBoneIndex.hips]!),
    ).y;

  test("only bows a posture whose duck drops nothing", () => {
    assert.deepEqual(ducked({ share: 0.4, drop: 0 }), duckPrepareBowed(standing)(0.4));
  });

  test("lowers the hips by the drop and keeps the bow", () => {
    const low: IAutoMovieMotionHumanPosture = ducked({ share: 1, drop: 0.12 });
    assert.ok(nclose(hipsHeight(standing) - hipsHeight(low), 0.12, 1e-9));
    assert.deepEqual(low.joints.neck, duckPrepareBowed(standing)(1).joints.neck);
  });
});
