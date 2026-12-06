import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { MARGIN as STEP_OVER_MARGIN } from "../body-kinematics/step-over/MARGIN";
import { TRAIL as STEP_OVER_TRAIL } from "../body-kinematics/step-over/TRAIL";
import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
import { prepareHumanFootRotation } from "../foot-support/prepareHumanFootRotation";
import { stepOverPathSwing } from "./stepOverPathSwing";

describe("stepOverPathSwing", () => {
  test("computes lead and trail clearance heights, Bezier approach/departure ramps, and taut-string swing paths", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const origin = { x: 0, y: 0, z: 0 };
    const framed = prepareHumanFrame({ origin, yaw: 0 });
    const leftTurn = prepareHumanFootRotation(body, "left", 0);
    const rightTurn = prepareHumanFootRotation(body, "right", 0);
    const feet = {
      left: { x: 0.1, y: context.entry.feet.left.ankle.y, z: 0 },
      right: { x: -0.1, y: context.entry.feet.right.ankle.y, z: 0 },
    };
    const end = {
      left: { x: 0.1, y: context.entry.feet.left.ankle.y, z: 0.72 },
      right: { x: -0.1, y: context.entry.feet.right.ankle.y, z: 0.72 },
    };

    const swing = stepOverPathSwing({
      body,
      obstacle: {
        at: { x: 0, y: 0, z: 0.36 },
        width: 0.8,
        depth: 0.16,
        height: 0.22,
        yaw: 0,
      },
      origin,
      framed,
      near: 0.28,
      far: 0.44,
      ground: 0.04,
      lead: "right",
      trail: "left",
      feet,
      end,
      heading: () => 0,
      pitched: { left: leftTurn, right: rightTurn },
      flat: {
        left: (ankle) => ({ ankle, rotation: leftTurn(0) }),
        right: (ankle) => ({ ankle, rotation: rightTurn(0) }),
      },
    });

    assert.ok(nclose(swing.top.right, 0.22 + STEP_OVER_MARGIN, 1e-12));
    assert.ok(nclose(swing.top.left, 0.22 + STEP_OVER_TRAIL, 1e-12));
    assert.equal(swing.surface.right(0.1), 0);
    assert.ok(nclose(swing.surface.right(0.36), 0.22 + STEP_OVER_MARGIN, 1e-12));
    assert.equal(swing.surface.right(0.6), 0.04);

    const smooth = swing.prepareSmooth(0.2, 0.6);
    assert.equal(smooth(0.2), 0);
    assert.ok(nclose(smooth(0.4), 0.5, 1e-12));
    assert.equal(smooth(0.6), 1);
    const stepFn = swing.prepareSmooth(0.5, 0.5);
    assert.equal(stepFn(0.49), 0);
    assert.equal(stepFn(0.5), 1);

    assert.ok(nclose(swing.envelopes.toe(0.36), swing.top.right, 1e-12));

    const leadSwing = swing.path("right", 0);
    const startFoot = leadSwing(0);
    const midFoot = leadSwing(0.5);
    const endFoot = leadSwing(1);
    assert.ok(vclose(startFoot.ankle, feet.right, 1e-6));
    assert.ok(vclose(endFoot.ankle, end.right, 1e-6));
    assert.ok(midFoot.ankle.y > swing.top.right);
  });
});
