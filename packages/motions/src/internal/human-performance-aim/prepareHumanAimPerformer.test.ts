import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanAimPerformer } from "./prepareHumanAimPerformer";

test("uses the body's eye lines and reach without demanding a pose", async () => {
  const original = await humanFixtureBody("m-average");
  const body = {
    ...original,
    measure: {
      ...original.measure,
      hipHeight: 1.2,
      thigh: 0.4,
      chestHeight: 1.45,
      neckHeight: 1.5,
      headHeight: 1.7,
      upperArm: 0.25,
      forearm: 0.375,
      hand: 0.125,
    },
  };
  const prepareBones = (): never => {
    throw new Error("The frame's measures should not read a pose");
  };
  const anonymous = prepareHumanAimPerformer(body, prepareBones);
  assert.deepEqual(anonymous.heights, { low: 1, middle: 1.45, high: 1.6 });
  assert.equal(anonymous.range, 0.75);
  assert.equal(anonymous.body, body);
  assert.equal(anonymous.prepareBones, prepareBones);
  assert.equal(Object.hasOwn(anonymous, "subject"), false);
  assert.equal(prepareHumanAimPerformer(body, prepareBones, "reader").subject, "reader");
});
