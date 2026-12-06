import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { syntheticHumanPlan } from "../../../../../test/src/support/motions/synthetic/syntheticHumanPlan";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { prepareLap } from "./prepareLap";

describe("prepareLap", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("extracts lap midpoint and forward yaw on a seated partner and refuses a standing partner", () => {
    const stand = prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 90);
    // Flex both hips ~90 degrees so thighs lie horizontal along the +90 deg (+X) facing.
    const seatedPosture = {
      ...stand,
      root: { x: 0, y: 0.5, z: 0 },
      joints: {
        ...stand.joints,
        leftUpperLeg: [90, 0, 0] as const,
        rightUpperLeg: [90, 0, 0] as const,
        leftLowerLeg: [90, 0, 0] as const,
        rightLowerLeg: [90, 0, 0] as const,
      },
      limbs: {},
    };
    const seatedContext = motionActionContext(body, {}, {
      partners: [
        {
          subject: "host",
          body,
          plan: syntheticHumanPlan({ duration: 2, posture: seatedPosture }),
        },
      ],
    });
    const host = seatedContext.performer("host");
    const readLap = prepareLap(host, "host");
    const lap = readLap(host.prepareBones()(0));

    assert.ok(nclose(lap.frame.position.z, 0, 1e-4));
    assert.ok(lap.frame.position.x > 0.1);

    // Standing upright partner has vertical thighs (hips.y - knees.y ≈ thigh length) -> refused.
    const standingContext = motionActionContext(body, {}, {
      partners: [
        {
          subject: "standingHost",
          body,
          plan: syntheticHumanPlan({ duration: 2, posture: stand }),
        },
      ],
    });
    const standingHost = standingContext.performer("standingHost");
    const readStanding = prepareLap(standingHost, "standingHost");
    assert.throws(
      () => readStanding(standingHost.prepareBones()(0)),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "partner",
    );
  });
});
