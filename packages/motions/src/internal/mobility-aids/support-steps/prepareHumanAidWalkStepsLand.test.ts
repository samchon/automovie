import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { prepareHumanAidWalkStepsLand } from "./prepareHumanAidWalkStepsLand";

describe("prepareHumanAidWalkStepsLand", () => {
  test("preserves vertical floor height, lands identically on zero-distance steps, and replays deterministically by seed", async () => {
    const body = await humanFixtureBody("m-average");
    const ctxA = motionActionContext(body, {}, { seed: "aid-land" });
    const ctxB = motionActionContext(body, {}, { seed: "aid-land" });

    const landA = prepareHumanAidWalkStepsLand(ctxA);
    const landB = prepareHumanAidWalkStepsLand(ctxB);

    const stationary = landA(0, "left", { x: 0.1, y: 0.05, z: 0.2 }, { x: 0.1, y: 0.05, z: 0.2 }, 0.8);
    assert.ok(vclose(stationary, { x: 0.1, y: 0.05, z: 0.2 }, 1e-12));

    const markA = landA(1, "right", { x: -0.1, y: 0.05, z: 0 }, { x: -0.1, y: 0.05, z: 0.35 }, 0.9);
    const markB = landB(1, "right", { x: -0.1, y: 0.05, z: 0 }, { x: -0.1, y: 0.05, z: 0.35 }, 0.9);
    assert.equal(markA.y, 0.05);
    assert.ok(vclose(markA, markB, 1e-12));
  });
});
