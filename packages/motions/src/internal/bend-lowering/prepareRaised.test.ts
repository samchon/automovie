import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareRaised } from "./prepareRaised";

describe("prepareRaised", async () => {
  const body = await humanFixtureBody("m-average");
  const raise = prepareRaised(body, "left");
  const mtp = prepareHumanFootPoint(body, "left", "mtp")();
  const heel = prepareHumanFootPoint(body, "left", "heel")();
  const goal = { point: { x: 0.1, y: 0.08, z: 0 }, bend: { x: 0.1, y: 0.5, z: 0.2 }, rotation: HumanFootRotation(15, 0), planted: true };

  test("rocks the foot about its toe joint: the joint stays, the heel rises, the contact moves to the joint", () => {
    const raised = raise(goal, 25);
    const before = { ankle: goal.point, rotation: goal.rotation };
    const after = { ankle: raised.point, rotation: raised.rotation! };
    assert.ok(vclose(mtp(after), mtp(before), 1e-9));
    assert.ok(heel(after).y > heel(before).y);
    assert.deepEqual(raised.contact, prepareHumanFootOffset(body, "left", "mtp")());
    assert.equal(raised.planted, true);
  });

  test("keeps the foot flat at no heel rise", () => {
    const flat = raise(goal, 0);
    assert.ok(vclose(flat.point, goal.point, 1e-9));
  });
});
