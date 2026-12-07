import type { IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readHumanGuardAdvance } from "./readHumanGuardAdvance";

describe("readHumanGuardAdvance", () => {
  test("stands still when the target is already within reach and advances horizontally along the target ray up to stance length", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const effector = { type: "hand" as const, side: "right" as const, surface: "fist" as const };

    const near: IAutoMovieVector3 = readHumanGuardAdvance(context, {
      side: "right",
      effector,
      target: {
        type: "world",
        transform: {
          position: { x: 0, y: 1.35, z: 0.35 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    });
    assert.deepEqual(near, { x: 0, y: 0, z: 0 });

    const far: IAutoMovieVector3 = readHumanGuardAdvance(context, {
      side: "right",
      effector,
      target: {
        type: "world",
        transform: {
          position: { x: 3, y: 1.35, z: 4 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    });
    assert.equal(far.y, 0);
    assert.ok(far.x > 0 && far.z > 0);
    // Direction matches horizontal ray (3, 0, 4) -> x / z = 3 / 4.
    assert.ok(Math.abs(far.x / far.z - 0.75) <= 0.02);
    assert.ok(Math.hypot(far.x, far.z) < 1.5);
  });
});
