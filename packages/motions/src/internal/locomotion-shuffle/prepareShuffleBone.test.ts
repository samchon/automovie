import type { IAutoMovieMotionHumanPreparedRoot } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareShuffleBone } from "./prepareShuffleBone";

describe("prepareShuffleBone", () => {
  test("carries the bone's neutral offset rigidly along the prepared root curve", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const root: IAutoMovieMotionHumanPreparedRoot = {
      type: "root",
      start: 0,
      end: 1.0,
      position: {
        times: [0, 1.0],
        width: 3,
        degree: 1,
        coefficients: [0, 0.4, ctx.entry.posture.root.y, 0, 0, 0.6],
      },
      rotation: {
        times: [0, 1.0],
        width: 4,
        degree: 0,
        coefficients: [0, 0, 0],
        origins: [0, 0, 0, 1],
      },
    };

    const readLeftHip = prepareShuffleBone(ctx, root, "leftUpperLeg");
    const startHip = readLeftHip(0).position;
    const endHip = readLeftHip(1.0).position;
    assert.ok(
      vclose(
        { x: endHip.x - startHip.x, y: endHip.y - startHip.y, z: endHip.z - startHip.z },
        { x: 0.4, y: 0, z: 0.6 },
        1e-9,
      ),
    );
  });
});
