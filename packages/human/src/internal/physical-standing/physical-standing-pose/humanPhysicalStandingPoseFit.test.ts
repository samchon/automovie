import type {
  IAutoMovieFitHumanPhysicalStandingPose,
  IAutoMovieHumanCanonicalBody,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCanonicalBodyPrepare } from "../../canonical-body/canonical-body/humanCanonicalBodyPrepare";
import { humanPhysicalStandingPoseFit } from "./humanPhysicalStandingPoseFit";

const BODY: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(M_AVERAGE.params, { id: "m-average", mass: M_AVERAGE.mass });

describe("humanPhysicalStandingPoseFit", () => {
  test("refuses a tolerance that is not positive and iterations outside 1 to 64", () => {
    for (const tolerance of [0, -1e-6]) assert.deepEqual(humanPhysicalStandingPoseFit(input({ tolerance })), { success: false, reason: "input" });
    for (const iterations of [0, 65]) assert.deepEqual(humanPhysicalStandingPoseFit(input({ iterations })), { success: false, reason: "input" });
  });

  test("refuses a massless profile, a segment without a target and a target whose rotation is not unit", () => {
    assert.deepEqual(humanPhysicalStandingPoseFit(input({ profile: { ...BODY.profile, mass: 0 } })), { success: false, reason: "input" });
    const missing: Record<string, IAutoMovieRigidTransform> = neutral();
    delete missing["leftFoot"];
    assert.deepEqual(humanPhysicalStandingPoseFit(input({ targets: missing })), { success: false, reason: "input" });
    const scaled: Record<string, IAutoMovieRigidTransform> = neutral();
    scaled["chest"] = { position: { x: 0, y: 1.3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1.01 } };
    assert.deepEqual(humanPhysicalStandingPoseFit(input({ targets: scaled })), { success: false, reason: "input" });
  });

  test("refuses targets that pull a joint apart", () => {
    const pulled: Record<string, IAutoMovieRigidTransform> = neutral();
    const head: IAutoMovieRigidTransform | undefined = pulled["head"];
    assert.ok(head !== undefined);
    pulled["head"] = { position: { ...head.position, y: head.position.y + 0.01 }, rotation: head.rotation };
    assert.deepEqual(humanPhysicalStandingPoseFit(input({ targets: pulled })), { success: false, reason: "anchor" });
  });

  test("refuses a profile whose leg chain is broken or whose foot carries no hull", () => {
    const broken: IAutoMoviePhysicalProfile = {
      ...BODY.profile,
      joints: BODY.profile.joints.filter((joint: IAutoMoviePhysicalJoint): boolean => joint.child !== "rightToes"),
    };
    assert.deepEqual(humanPhysicalStandingPoseFit(input({ profile: broken })), { success: false, reason: "support-geometry" });
    const round: IAutoMoviePhysicalProfile = {
      ...BODY.profile,
      segments: BODY.profile.segments.map(
        (segment: IAutoMoviePhysicalSegment): IAutoMoviePhysicalSegment =>
          segment.bone !== "leftFoot"
            ? segment
            : {
                ...segment,
                shapes: [{ kind: "sphere", id: "leftFoot", material: "skin", radius: 0.05, transform: segment.neutral }],
              },
      ),
    };
    assert.deepEqual(humanPhysicalStandingPoseFit(input({ profile: round })), { success: false, reason: "support-geometry" });
  });
});

function neutral(): Record<string, IAutoMovieRigidTransform> {
  return Object.fromEntries(
    BODY.profile.segments.map((segment: IAutoMoviePhysicalSegment): [string, IAutoMovieRigidTransform] => [segment.bone, segment.neutral]),
  );
}

function input(change: Partial<IAutoMovieFitHumanPhysicalStandingPose.IInput>): IAutoMovieFitHumanPhysicalStandingPose.IInput {
  return { profile: BODY.profile, targets: neutral(), floor: 0, tolerance: 0.000025, iterations: 32, ...change };
}
