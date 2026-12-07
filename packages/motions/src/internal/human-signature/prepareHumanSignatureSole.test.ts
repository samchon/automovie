import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanSignature } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanFootSockets } from "../foot-support/prepareHumanFootSockets";
import { prepareHumanSignatureSole } from "./prepareHumanSignatureSole";

describe("prepareHumanSignatureSole", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = motionActionContext(body, {}).entry.posture;
  const bones = body.poseResolution.read(prepareAssembleHumanPosture(body)(posture).pose).map();
  const reader: IAutoMovieMotionHumanSignature.IReader = {
    motion: { end: 1, bones: () => () => bones },
    subject: "ana",
    body,
    yaw: 0,
  };

  test("reads the lowest of the foot's sockets", () => {
    for (const side of ["left", "right"] as const) {
      const points = prepareHumanFootSockets(body, side)(bones).map((socket) => socket.point);
      const sole = prepareHumanSignatureSole(reader, side)(0);
      assert.ok(points.some((point) => vclose(point, sole, 1e-12)), side);
      for (const point of points) assert.ok(sole.y <= point.y, side);
    }
  });
});
