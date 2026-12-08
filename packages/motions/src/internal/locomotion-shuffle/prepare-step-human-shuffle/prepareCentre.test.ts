import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";

import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import { prepareCentre } from "./prepareCentre";

describe("prepareCentre", () => {
  test("returns the ankle midpoint without a pivot and the pivot foot's ball socket with a pivot", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const feet = {
      left: ctx.entry.feet.left,
      right: ctx.entry.feet.right,
    };

    const mid = prepareCentre(body, undefined)(feet);
    assert.ok(
      vclose(
        mid,
        {
          x: 0.5 * (feet.left.ankle.x + feet.right.ankle.x),
          y: 0.5 * (feet.left.ankle.y + feet.right.ankle.y),
          z: 0.5 * (feet.left.ankle.z + feet.right.ankle.z),
        },
        1e-12,
      ),
    );

    const leftBall = prepareHumanFootPoint(body, "left", "ball")()(feet.left);
    assert.ok(vclose(prepareCentre(body, "left")(feet), leftBall, 1e-12));
  });
});
