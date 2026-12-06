import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanArmObservationMoved } from "./prepareHumanArmObservationMoved";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanArmObservationMoved", () => {
  test("reports zero error when perceived is absent and exact world displacement when goal shifts from perceived", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const posture: IAutoMovieMotionHumanPosture = motionActionContext(
      body,
      {},
    ).entry.posture;
    const rest = {
      upper: [0, 0, 0] as const,
      lower: [0, 0, 0] as const,
      hand: [0, 0, 0] as const,
    };

    const stillCarry: IAutoMovieMotionHumanArmPlanned.IPlanned = {
      side: "right",
      rest,
      goal: (): IAutoMovieHumanLimbGoal => ({
        point: { x: 0.25, y: 1.0, z: 0.35 },
        bend: { x: 0.35, y: 0.9, z: 0.1 },
        contact: { x: 0, y: -0.04, z: 0 },
      }),
      weight: (): number => 1,
    };
    const stillRead = prepareHumanArmObservationMoved(body, stillCarry)(
      posture,
      0.5,
    );
    assert.deepEqual(stillRead.error, { x: 0, y: 0, z: 0 });
    assert.deepEqual(stillRead.contact, { x: 0, y: -0.04, z: 0 });

    const shiftedCarry: IAutoMovieMotionHumanArmPlanned.IPlanned = {
      side: "right",
      rest,
      goal: (): IAutoMovieHumanLimbGoal => ({
        point: { x: 0.37, y: 0.95, z: 0.43 },
        bend: { x: 0.35, y: 0.9, z: 0.1 },
      }),
      perceived: (): IAutoMovieHumanLimbGoal => ({
        point: { x: 0.25, y: 1.0, z: 0.35 },
        bend: { x: 0.35, y: 0.9, z: 0.1 },
      }),
      weight: (): number => 1,
    };
    const shiftedRead = prepareHumanArmObservationMoved(body, shiftedCarry)(
      posture,
      0.5,
    );
    assert.ok(Math.abs(shiftedRead.error.x - 0.12) < 1e-9);
    assert.ok(Math.abs(shiftedRead.error.y - -0.05) < 1e-9);
    assert.ok(Math.abs(shiftedRead.error.z - 0.08) < 1e-9);
  });
});
