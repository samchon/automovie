import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { syntheticHumanPlan } from "../../../../../test/src/support/motions/synthetic/syntheticHumanPlan";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { prepareBaseLap } from "./prepareBaseLap";
import { sitOnLap } from "./sitOnLap";

describe("prepareBaseLap", () => {
  function hostPartner(body: IAutoMovieMotionHumanBody, hipY: number) {
    const stand = prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
    return {
      subject: "host",
      body,
      plan: syntheticHumanPlan({
        duration: 8,
        posture: {
          ...stand,
          root: { x: 0, y: hipY - body.measure.hipHeight, z: 0 },
          joints: {
            ...stand.joints,
            leftUpperLeg: [90, 0, 0] as const,
            rightUpperLeg: [90, 0, 0] as const,
            leftLowerLeg: [90, 0, 0] as const,
            rightLowerLeg: [90, 0, 0] as const,
          },
          limbs: {},
        },
      }),
    };
  }

  test("admits matching bilateral lap instants and refuses non-positive or mismatched seated times", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(
      body,
      {},
      {
        at: { x: 0, y: 0, z: 0.55 },
        partners: [hostPartner(body, 0.36)],
      },
    );
    const reference = sitOnLap.plan({
      ...context,
      params: { partner: "host", hold: 0.5 },
    });
    const seated = reference.events.find((e) => e.name === "seated")!.time;
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lead", length: seated, fixed: true, event: false },
        { name: "seated", length: 0.2, fixed: true },
        { name: "wrongSeated", length: reference.end - seated - 0.2, fixed: true },
      ],
    });

    const prepared = prepareBaseLap(context, {
      phases,
      partner: "host",
      times: { seated: "seated" },
    });
    assert.equal(
      prepared.contacts.filter((c) => c.part === "seat").length,
      2,
    );

    assert.throws(
      () =>
        prepareBaseLap(context, {
          phases,
          partner: "host",
          times: { seated: "start" },
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "seated",
    );

    assert.throws(
      () =>
        prepareBaseLap(context, {
          phases,
          partner: "host",
          times: { seated: "wrongSeated" },
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "seated",
    );
  });
});
