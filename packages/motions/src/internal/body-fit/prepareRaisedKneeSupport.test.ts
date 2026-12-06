import type { IAutoMovieMotionHumanBodyFitTypes, IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareRaisedKneeSupport } from "./prepareRaisedKneeSupport";

describe("prepareRaisedKneeSupport", async () => {
  const body = await humanFixtureBody("m-average");
  const support = prepareRaisedKneeSupport(body);
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  type Merit = Parameters<ReturnType<typeof prepareRaisedKneeSupport>>[5];
  const merit = {} as unknown as Merit;
  const contact = (part: string): IAutoMovieMotionHumanSupport.IContact =>
    ({ part, kind: "bear" }) as unknown as IAutoMovieMotionHumanSupport.IContact;
  const target = (bone: string, y: number, extra: object = {}): IAutoMovieMotionHumanBodyFitTypes.ITarget =>
    ({ bone, goal: { x: 0, y, z: 0 }, axes: ["x", "y", "z"], ...extra }) as unknown as IAutoMovieMotionHumanBodyFitTypes.ITarget;
  const tripod = [contact("leftKnee"), contact("rightFoot"), contact("leftHand"), contact("rightHand")];

  test("builds no tripod from other than four contacts", () => {
    assert.equal(support(posture, posture, tripod.slice(0, 3), [], [], merit), undefined);
  });

  test("builds no tripod without a knee, both hands and the opposite foot", () => {
    const feet = [contact("leftFoot"), contact("rightFoot"), contact("leftHand"), contact("rightHand")];
    assert.equal(support(posture, posture, feet, feet.map(() => target("hips", 0)), [], merit), undefined);
    const sameSide = [contact("leftKnee"), contact("leftFoot"), contact("leftHand"), contact("rightHand")];
    assert.equal(support(posture, posture, sameSide, sameSide.map(() => target("hips", 0.4)), [], merit), undefined);
  });

  test("builds no tripod for a knee on the floor or a target held on a body or bound", () => {
    const grounded = [target("leftLowerLeg", 0), target("rightFoot", 0), target("leftHand", 0.3), target("rightHand", 0.3)];
    assert.equal(support(posture, posture, tripod, grounded, [], merit), undefined);
    const bound = [target("leftLowerLeg", 0.4), target("rightFoot", 0), target("leftHand", 0.3, { on: "rail" }), target("rightHand", 0.3)];
    assert.equal(support(posture, posture, tripod, bound, [], merit), undefined);
  });
});
