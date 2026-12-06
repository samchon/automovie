import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareKneePlanes } from "./prepareKneePlanes";

describe("prepareKneePlanes", async () => {
  const body = await humanFixtureBody("m-average");
  const stance = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 30, {});
  const crouched = { ...stance, root: { ...stance.root, y: stance.root.y - 0.2 } };
  const planes = prepareKneePlanes(body);

  test("bends each knee a shank from its ankle goal, in the leg's sagittal plane, ahead of the leg", () => {
    const out = planes(crouched);
    for (const side of ["left", "right"] as const) {
      const goal = out.limbs[`${side}Leg`]!;
      const knee = goal.bend!;
      const d = { x: knee.x - goal.point.x, y: knee.y - goal.point.y, z: knee.z - goal.point.z };
      assert.ok(nclose(Math.hypot(d.x, d.y, d.z), body.measure.shank, 1e-9), side);
      // Lateral offset in the heading frame is zero, and the knee leads the ankle.
      const yaw: number = (30 * Math.PI) / 180;
      assert.ok(nclose(d.x * Math.cos(yaw) - d.z * Math.sin(yaw), 0, 1e-9), side);
      assert.ok(d.x * Math.sin(yaw) + d.z * Math.cos(yaw) > 0, side);
    }
  });

  test("keeps everything else in the posture", () => {
    const out = planes(crouched);
    assert.equal(out.root, crouched.root);
    assert.equal(out.limbs.leftLeg!.point, crouched.limbs.leftLeg!.point);
  });
});
