import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieHumanCanonicalBody, IAutoMoviePhysicalJoint, IAutoMoviePhysicalSegment, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCanonicalBodyPrepare } from "../../canonical-body/canonical-body/humanCanonicalBodyPrepare";
import { humanPhysicalSoleAnchor } from "./humanPhysicalSoleAnchor";

const BODY: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(M_AVERAGE.params, { id: "m-average", mass: M_AVERAGE.mass });
const POSES: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
  BODY.profile.segments.map((segment: IAutoMoviePhysicalSegment): [string, IAutoMovieRigidTransform] => [segment.bone, segment.neutral]),
);

describe("humanPhysicalSoleAnchor", () => {
  test("reads the joint's child-frame point through its child segment's pose", () => {
    const joint: IAutoMoviePhysicalJoint = BODY.profile.joints.find((j: IAutoMoviePhysicalJoint): boolean => j.child === "leftLowerLeg")!;
    const pose: IAutoMovieRigidTransform = POSES["leftLowerLeg"]!;
    const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(pose.rotation, joint.childFrame.position),
    );
    const actual: IAutoMovieVector3 = humanPhysicalSoleAnchor(BODY.profile, POSES, "leftLowerLeg");
    assert.ok(AutoMovieEngineVector3.distance(actual, expected) <= 1e-12);
  });

  test("stands a resting knee between its hip and its ankle", () => {
    const hip: IAutoMovieVector3 = humanPhysicalSoleAnchor(BODY.profile, POSES, "leftUpperLeg");
    const knee: IAutoMovieVector3 = humanPhysicalSoleAnchor(BODY.profile, POSES, "leftLowerLeg");
    const ankle: IAutoMovieVector3 = humanPhysicalSoleAnchor(BODY.profile, POSES, "leftFoot");
    assert.ok(hip.y > knee.y && knee.y > ankle.y);
  });
});
