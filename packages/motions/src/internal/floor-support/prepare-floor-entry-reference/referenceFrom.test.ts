import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { prepareHips } from "../prepareHips";
import { referenceFrom } from "./referenceFrom";

describe("referenceFrom", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const stand = prepareStandPosture(body);
  const yaw = context.entry.posture.yaw;

  test("stands over the midpoint of the entry's ankles, on the floor, facing the entry's way", () => {
    const { left, right } = context.entry.feet;
    const reference = referenceFrom(context, "feet", context.entry.posture);
    assert.deepEqual(
      reference,
      stand({ x: (left.ankle.x + right.ankle.x) * 0.5, y: 0, z: (left.ankle.z + right.ankle.z) * 0.5 }, yaw),
    );
  });

  test("stands under the entered posture's hips, on the floor, facing the entry's way", () => {
    const entered = stand({ x: 0.4, y: 0, z: -0.3 }, yaw);
    const hips = prepareHips(body)(entered);
    assert.deepEqual(referenceFrom(context, "hips", entered), stand({ x: hips.x, y: 0, z: hips.z }, yaw));
  });
});
