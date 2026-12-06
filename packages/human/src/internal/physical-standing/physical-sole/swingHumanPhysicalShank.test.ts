import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieHumanCanonicalBody, IAutoMoviePhysicalJoint, IAutoMoviePhysicalSegment, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCanonicalBodyPrepare } from "../../canonical-body/canonical-body/humanCanonicalBodyPrepare";
import { humanPhysicalSoleAnchor } from "./humanPhysicalSoleAnchor";
import { swingHumanPhysicalShank } from "./swingHumanPhysicalShank";

const BODY: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(M_AVERAGE.params, { id: "m-average", mass: M_AVERAGE.mass });
const TOLERANCE: number = 1e-9;

describe("swingHumanPhysicalShank", () => {
  test("keeps a leg whose knee still stands a shank's length from the planted ankle", () => {
    const poses: Record<string, IAutoMovieRigidTransform> = neutral();
    const before: Record<string, IAutoMovieRigidTransform> = neutral();
    assert.equal(swingHumanPhysicalShank(BODY.profile, poses, "left", pose(before, "leftFoot")), true);
    for (const bone of ["leftUpperLeg", "leftLowerLeg", "leftFoot", "leftToes"]) same(pose(poses, bone), pose(before, bone), bone);
  });

  test("bends the knee of a leg the planted ankle comes nearer, keeping both its bones' lengths", () => {
    const poses: Record<string, IAutoMovieRigidTransform> = neutral();
    const before: Record<string, IAutoMovieRigidTransform> = neutral();
    const hip: IAutoMovieVector3 = humanPhysicalSoleAnchor(BODY.profile, before, "leftUpperLeg");
    const knee: IAutoMovieVector3 = humanPhysicalSoleAnchor(BODY.profile, before, "leftLowerLeg");
    const ankle: IAutoMovieVector3 = humanPhysicalSoleAnchor(BODY.profile, before, "leftFoot");
    // The body dropped 50 mm onto the foot: the planted foot stands that much nearer the hip.
    const planted: IAutoMovieRigidTransform = lift(pose(before, "leftFoot"), 0.05);
    assert.equal(swingHumanPhysicalShank(BODY.profile, poses, "left", planted), true);

    const target: IAutoMovieVector3 = lift({ position: ankle, rotation: planted.rotation }, 0.05).position;
    const bent: IAutoMovieVector3 = humanPhysicalSoleAnchor(BODY.profile, poses, "leftLowerLeg");
    near([AutoMovieEngineVector3.distance(humanPhysicalSoleAnchor(BODY.profile, poses, "leftUpperLeg"), hip)], [0], "hip");
    near([AutoMovieEngineVector3.distance(bent, hip)], [AutoMovieEngineVector3.distance(knee, hip)], "thigh");
    near([AutoMovieEngineVector3.distance(bent, target)], [AutoMovieEngineVector3.distance(ankle, knee)], "shank");
    // The shank's own ankle point reaches the planted ankle; the knee stays in the plane of its bend.
    near(vector(parentPoint(poses, "leftFoot")), vector(target), "ankle");
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      AutoMovieEngineVector3.subtract(knee, hip),
      AutoMovieEngineVector3.subtract(target, hip),
    );
    near([AutoMovieEngineVector3.dot(normal, AutoMovieEngineVector3.subtract(bent, hip))], [0], "plane");
    // The neutral leg is straight, so it has no bend plane of its own: the knee goes forward, toward the toes.
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(humanPhysicalSoleAnchor(BODY.profile, before, "leftToes"), ankle);
    assert.ok(AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(bent, knee), toward) > 0, "forward");
    same(pose(poses, "leftFoot"), planted, "foot");
  });

  test("carries the toes rigidly with the foot", () => {
    const poses: Record<string, IAutoMovieRigidTransform> = neutral();
    const before: Record<string, IAutoMovieRigidTransform> = neutral();
    const planted: IAutoMovieRigidTransform = lift(pose(before, "leftFoot"), 0.05);
    swingHumanPhysicalShank(BODY.profile, poses, "left", planted);
    const local = (frames: Record<string, IAutoMovieRigidTransform>): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(pose(frames, "leftFoot").rotation),
        AutoMovieEngineVector3.subtract(pose(frames, "leftToes").position, pose(frames, "leftFoot").position),
      );
    near(vector(local(poses)), vector(local(before)), "toes");
  });

  test("refuses an ankle beyond the hip's reach", () => {
    const poses: Record<string, IAutoMovieRigidTransform> = neutral();
    assert.equal(swingHumanPhysicalShank(BODY.profile, poses, "left", lift(pose(neutral(), "leftFoot"), -0.5)), false);
  });
});

function neutral(): Record<string, IAutoMovieRigidTransform> {
  return Object.fromEntries(
    BODY.profile.segments.map((segment: IAutoMoviePhysicalSegment): [string, IAutoMovieRigidTransform] => [
      segment.bone,
      { position: { ...segment.neutral.position }, rotation: { ...segment.neutral.rotation } },
    ]),
  );
}

function pose(poses: Record<string, IAutoMovieRigidTransform>, bone: string): IAutoMovieRigidTransform {
  const found: IAutoMovieRigidTransform | undefined = poses[bone];
  assert.ok(found !== undefined, bone);
  return found;
}

function lift(from: IAutoMovieRigidTransform, by: number): IAutoMovieRigidTransform {
  return { position: { ...from.position, y: from.position.y + by }, rotation: from.rotation };
}

/** The joint's place read on its parent segment. */
function parentPoint(poses: Record<string, IAutoMovieRigidTransform>, child: string): IAutoMovieVector3 {
  const joint: IAutoMoviePhysicalJoint | undefined = BODY.profile.joints.find((j: IAutoMoviePhysicalJoint): boolean => j.child === child);
  assert.ok(joint !== undefined, child);
  const parent: IAutoMovieRigidTransform = pose(poses, joint.parent);
  return AutoMovieEngineVector3.add(parent.position, AutoMovieEngineQuaternion.rotateVector(parent.rotation, joint.parentFrame.position));
}

function vector(v: IAutoMovieVector3): number[] {
  return [v.x, v.y, v.z];
}

function same(actual: IAutoMovieRigidTransform, expected: IAutoMovieRigidTransform, label: string): void {
  near([...vector(actual.position), actual.rotation.x, actual.rotation.y, actual.rotation.z, actual.rotation.w], [
    ...vector(expected.position),
    expected.rotation.x,
    expected.rotation.y,
    expected.rotation.z,
    expected.rotation.w,
  ], label);
}

function near(actual: readonly number[], expected: readonly number[], label: string): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= TOLERANCE, `${label}: ${actual} vs ${expected}`),
  );
}
