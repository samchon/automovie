import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareBlendHumanJointBetween } from "./prepareBlendHumanJointBetween";

describe("prepareBlendHumanJointBetween", () => {
  test("blends elbow flexion linearly and keeps swing-twist shoulder blends inside the clinical ROM", async () => {
    const body = await humanFixtureBody("m-average");

    const elbow = prepareBlendHumanJointBetween(body, "leftLowerArm")(
      [20, 0, 0],
      [80, 0, 0],
    );
    assert.ok(Math.abs(elbow(0.5)[0] - 50) <= 1e-6);

    const fromShoulder: readonly [number, number, number] = [10, 15, -5];
    const toShoulder: readonly [number, number, number] = [65, 35, 15];
    const shoulder = prepareBlendHumanJointBetween(body, "leftUpperArm")(
      fromShoulder,
      toShoulder,
    );
    assert.equal(shoulder(0), fromShoulder);
    assert.equal(shoulder(1), toShoulder);

    for (const ratio of [0.2, 0.5, 0.8]) {
      const [x, y, z] = shoulder(ratio);
      const projected = body.projection.values("leftUpperArm", x, y, z);
      assert.ok(Math.abs((projected.flexion ?? 0) - x) <= 1e-4);
      assert.ok(Math.abs((projected.abduction ?? 0) - y) <= 1e-4);
      assert.ok(Math.abs((projected.twist ?? 0) - z) <= 1e-4);
    }
  });
});
