import { assert, describe, test } from "../../../../../test/src/support/unit";
import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { prepareStandingLegs } from "./prepareStandingLegs";

describe("prepareStandingLegs", async () => {
  const body = await humanFixtureBody("m-average");

  test("plants each ankle on its foot, toed out by the angle on each side of the yaw", () => {
    const feet = { left: { x: 0.1, y: 0.08, z: 0 }, right: { x: -0.1, y: 0.08, z: 0 } };
    const legs = prepareStandingLegs(body, 9)(20)({ x: 0, y: 0.9, z: 0 }, feet);
    assert.equal(legs.leftLeg!.point, feet.left);
    assert.equal(legs.rightLeg!.point, feet.right);
    assert.ok(qclose(legs.leftLeg!.rotation!, humanFrameTurn(29), 1e-15));
    assert.ok(qclose(legs.rightLeg!.rotation!, humanFrameTurn(11), 1e-15));
    assert.equal(legs.leftLeg!.planted, true);
  });
});
