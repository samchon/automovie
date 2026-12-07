import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { syntheticHumanPlan } from "../../../../../test/src/support/motions/synthetic/syntheticHumanPlan";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { planSitOnLap } from "./planSitOnLap";

describe("planSitOnLap", () => {
  function hostPlan(body: IAutoMovieMotionHumanBody, duration: number) {
    const stand = prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
    const seatedPosture = {
      ...stand,
      root: { x: 0, y: 0.46 - body.measure.hipHeight, z: 0 },
      joints: {
        ...stand.joints,
        leftUpperLeg: [90, 0, 0] as const,
        rightUpperLeg: [90, 0, 0] as const,
        leftLowerLeg: [90, 0, 0] as const,
        rightLowerLeg: [90, 0, 0] as const,
      },
      limbs: {},
    };
    return syntheticHumanPlan({ duration, posture: seatedPosture });
  }

  test("replaces ground seat support with bilateral thighFrontLeft and thighFrontRight person contacts", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(
      body,
      { partner: "host", hold: 0.6 },
      {
        at: { x: 0, y: 0, z: 0.55 },
        partners: [{ subject: "host", body, plan: hostPlan(body, 6) }],
      },
    );

    const plan = planSitOnLap(context);
    const seatWindows = plan.contacts.filter((c) => c.part === "seat");
    assert.equal(seatWindows.length, 2);
    assert.deepEqual(
      seatWindows.map((c) => c.support),
      [
        { kind: "person", subject: "host", region: "thighFrontLeft" },
        { kind: "person", subject: "host", region: "thighFrontRight" },
      ],
    );

    const seatedTime = plan.events.find((e) => e.name === "seated")!.time;
    assert.ok(nclose(plan.end - seatedTime, 0.6, 1e-9));
    const startPosture = plan.posture(0);
    const seatedPosture = plan.posture(seatedTime);
    assert.ok(seatedPosture.root.y < startPosture.root.y - 0.15);
  });

  test("refuses sitting on the performer's own lap", async () => {
    const body = await humanFixtureBody("m-average");
    const selfContext = motionActionContext(body, { partner: "a" });
    assert.throws(
      () => planSitOnLap(selfContext),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "partner",
    );
  });
});
