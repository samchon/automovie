import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanThighTrap,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import { prepareThighTrap } from "./prepareThighTrap";

describe("prepareThighTrap", () => {
  /** A right-thigh reception of a resting football, which no flight brings in. */
  async function receive(): Promise<ReturnType<typeof prepareThighTrap>> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const model = requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create({ kind: "football" }));
    const ball = AutoMovieMotionHumanObject.prop("ball", model, { at: { x: 0, y: 0.6, z: 0.4 }, yaw: 0 });
    const standing: IAutoMovieMotionHumanThighTrap["gather"]["posture"] = { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} };
    const raised: IAutoMovieMotionHumanThighTrap["lift"]["posture"] = { ...standing, joints: { rightUpperLeg: [85, 0, 0] } };
    return prepareThighTrap(motionActionContext<IAutoMovieMotionHumanThighTrap>(
      body,
      {
        side: "right",
        ball: ball.subject,
        share: 0.6,
        gather: { seconds: 0.125, posture: standing },
        lift: { seconds: 0.25, posture: raised },
        receive: { seconds: 0.125, posture: raised },
        lower: { seconds: 0.25, posture: standing },
        settle: { seconds: 0.125, posture: standing },
      },
      { props: [ball] },
    ));
  }

  test("keeps the admitted support and reports the strike when no ball arrives", async (): Promise<void> => {
    const refused: ReturnType<typeof prepareThighTrap> = await receive();
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(refused);
    assert.deepEqual([finding.kind, finding.axis], ["reach", "time"]);
    assert.ok(refused.value !== null, "the support remains when the strike is refused");
    assert.deepEqual(refused.value.launches, []);
    assert.ok(
      refused.value.contacts.some(({ part }) => part === "leftFoot"),
      "the bearing left sole stays on the ground",
    );
  });
});
