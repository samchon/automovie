import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../../foot-support/prepareStandStance";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import { prepareSettling } from "./prepareSettling";

describe("prepareSettling", async () => {
  const body = await humanFixtureBody("m-average");
  const settling = prepareSettling(body);
  const resolve = prepareResolveHumanPosture(body);
  const laid = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});

  test("settles no hand the action is entered with where its trajectory lays it", () => {
    assert.deepEqual(settling(laid, resolve(laid).pose), { sides: {}, joints: {} });
  });

  test("settles only the hand entered elsewhere, from its arm's entered joints", () => {
    const raised = { ...laid, limbs: {}, joints: { ...laid.joints, leftUpperArm: [90, 0, 0] as [number, number, number] } };
    const settled = settling({ ...laid, limbs: {} }, resolve(raised).pose);
    assert.deepEqual(settled.sides, { left: true });
    assert.ok(settled.joints.leftUpperArm !== undefined);
    assert.ok(settled.joints.leftLowerArm !== undefined);
    assert.ok(settled.joints.leftHand !== undefined);
    assert.equal(settled.joints.rightUpperArm, undefined);
  });
});
