import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareBendFloorThumb } from "../body-kinematics/prepareBendFloorThumb";
import { humanHandShape } from "../hand-kinematics/humanHandShape";
import { prepareBendFloorHand } from "./prepareBendFloorHand";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareBendFloorHand", () => {
  test("applies the floor-clearing thumb metacarpal twist proportionally to weight on top of flat hand", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const upright: IAutoMovieMotionHumanPosture = motionActionContext(
      body,
      {},
    ).entry.posture;
    const weight = (t: number): number => Math.max(0, Math.min(1, t));
    const flat: IAutoMovieMotionHumanPrimitive = humanHandShape({
      side: "right",
      shape: "flat",
      start: 0,
      end: 1,
      weight,
    });
    const floorHand: IAutoMovieMotionHumanPrimitive = prepareBendFloorHand(
      body,
      upright,
      "right",
      1,
      weight,
    );
    const expectedTurn: number = prepareBendFloorThumb(body, "right")(upright);

    const atStartFlat = flat.write(upright, 0);
    const atStartFloor = floorHand.write(upright, 0);
    assert.deepEqual(
      atStartFloor.joints.rightThumbMetacarpal,
      atStartFlat.joints.rightThumbMetacarpal,
    );

    const atMidFlat = flat.write(upright, 0.5);
    const atMidFloor = floorHand.write(upright, 0.5);
    const atEndFlat = flat.write(upright, 1);
    const atEndFloor = floorHand.write(upright, 1);

    assert.ok(
      Math.abs(
        atMidFloor.joints.rightThumbMetacarpal![2] -
          (atMidFlat.joints.rightThumbMetacarpal![2] + expectedTurn * 0.5),
      ) < 1e-9,
    );
    assert.ok(
      Math.abs(
        atEndFloor.joints.rightThumbMetacarpal![2] -
          (atEndFlat.joints.rightThumbMetacarpal![2] + expectedTurn),
      ) < 1e-9,
    );
  });
});
