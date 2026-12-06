import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { openHumanPhysicalArms } from "./openHumanPhysicalArms";

const IDENTITY: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };
const CLEARANCE: number = 0.01;

describe("openHumanPhysicalArms", () => {
  test("leaves arms that already clear the body untouched", () => {
    const poses: Record<string, IAutoMovieRigidTransform> = seed(0.3);
    const before: string = JSON.stringify(poses);
    assert.equal(openHumanPhysicalArms(profile(), poses, CLEARANCE), true);
    assert.equal(JSON.stringify(poses), before);
  });

  test("turns an arm outward about its shoulder by the least angle that clears it", () => {
    // A 50 mm forearm sphere hangs 300 mm below a shoulder 100 mm out, inside the 100 mm pelvis
    // sphere. Turned outward by p, its centre (0, 0.3 - 0.3 cos p, 0.1 + 0.3 sin p) lies
    // sqrt(0.19 - 0.18 cos p + 0.06 sin p) from the pelvis; it clears by 10 mm at 0.16, where
    // 0.06 sin p - 0.18 cos p = -0.1644.
    const poses: Record<string, IAutoMovieRigidTransform> = seed(0.1);
    assert.equal(openHumanPhysicalArms(profile(), poses, CLEARANCE), true);
    const r: number = Math.hypot(0.06, 0.18);
    const p: number = Math.atan2(0.18, 0.06) + Math.asin(-0.1644 / r);
    near(position(poses, "leftLowerArm"), { x: 0, y: 0.3 - 0.3 * Math.cos(p), z: 0.1 + 0.3 * Math.sin(p) });
    // The shoulder turns in place; the other arm and the body stay.
    near(position(poses, "leftUpperArm"), { x: 0, y: 0.3, z: 0.1 });
    near(position(poses, "rightLowerArm"), { x: 0, y: 0, z: -0.3 });
    near(position(poses, "hips"), { x: 0, y: 0, z: 0 });
  });

  test("keeps an arm whose contact with the body the profile excludes", () => {
    const poses: Record<string, IAutoMovieRigidTransform> = seed(0.1);
    const excluded: IAutoMoviePhysicalProfile = { ...profile(), collisionExclusions: [{ a: "hips", b: "leftLowerArm", reason: "test" }] };
    assert.equal(openHumanPhysicalArms(excluded, poses, CLEARANCE), true);
    near(position(poses, "leftLowerArm"), { x: 0, y: 0, z: 0.1 });
  });

  test("fails when the shoulder has no abduction or its range cannot clear the arm", () => {
    assert.equal(openHumanPhysicalArms(profile("leftUpperArm.flexion"), seed(0.1), CLEARANCE), false);
    assert.equal(openHumanPhysicalArms(profile("leftUpperArm.abduction", (5 * Math.PI) / 180), seed(0.1), CLEARANCE), false);
  });
});

/** Seed frames: the pelvis at the origin, the shoulders 300 mm up, the left forearm `z` out. */
function seed(z: number): Record<string, IAutoMovieRigidTransform> {
  const at = (y: number, lateral: number): IAutoMovieRigidTransform => ({ position: { x: 0, y, z: lateral }, rotation: { ...IDENTITY } });
  return {
    hips: at(0, 0),
    leftUpperArm: at(0.3, z),
    leftLowerArm: at(0, z),
    rightUpperArm: at(0.3, -0.3),
    rightLowerArm: at(0, -0.3),
  };
}

/** A pelvis sphere of 100 mm and two arms, each a bare humerus and a 50 mm forearm sphere. */
function profile(channel: string = "leftUpperArm.abduction", range: number = Math.PI / 2): IAutoMoviePhysicalProfile {
  const sphere = (bone: string, radius: number): IAutoMoviePhysicalSegment => ({
    bone,
    neutral: { position: { x: 0, y: 0, z: 0 }, rotation: { ...IDENTITY } },
    mass: 1,
    centerOfMass: { x: 0, y: 0, z: 0 },
    inertia: { x: 1, y: 1, z: 1 },
    inertiaRotation: { ...IDENTITY },
    shapes:
      radius === 0
        ? []
        : [{ kind: "sphere", id: bone, material: "skin", radius, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { ...IDENTITY } } }],
  });
  const joint = (parent: string, child: string, axis: string): IAutoMoviePhysicalJoint => ({
    id: child,
    parent,
    child,
    parentFrame: { position: { x: 0, y: 0, z: 0 }, rotation: { ...IDENTITY } },
    childFrame: { position: { x: 0, y: 0, z: 0 }, rotation: { ...IDENTITY } },
    axes: [{ axis: "x", minimum: -range, maximum: range, stiffness: 1, damping: 1, maximumTorque: 1, channel: axis }],
  });
  return {
    id: "test",
    mass: 5,
    centerOfMass: { x: 0, y: 0, z: 0 },
    segments: [
      sphere("hips", 0.1),
      sphere("leftUpperArm", 0),
      sphere("leftLowerArm", 0.05),
      sphere("rightUpperArm", 0),
      sphere("rightLowerArm", 0.05),
    ],
    joints: [
      joint("hips", "leftUpperArm", channel),
      joint("leftUpperArm", "leftLowerArm", "leftLowerArm.flexion"),
      joint("hips", "rightUpperArm", "rightUpperArm.abduction"),
      joint("rightUpperArm", "rightLowerArm", "rightLowerArm.flexion"),
    ],
    materials: [],
    provenance: "test",
  };
}

function position(poses: Record<string, IAutoMovieRigidTransform>, bone: string): IAutoMovieVector3 {
  const pose: IAutoMovieRigidTransform | undefined = poses[bone];
  assert.ok(pose !== undefined, bone);
  return pose.position;
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const gap of [actual.x - expected.x, actual.y - expected.y, actual.z - expected.z])
    assert.ok(Math.abs(gap) <= 1e-9, `${JSON.stringify(actual)} vs ${JSON.stringify(expected)}`);
}
