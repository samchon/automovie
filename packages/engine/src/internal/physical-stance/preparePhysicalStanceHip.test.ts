import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { preparePhysicalStanceHip } from "./preparePhysicalStanceHip";

// A pelvis on two hips 0.2 m apart, its mass 0.3 m above them; each hip
// flexes about x (160 / 180 N m) and abducts about z (100 / 85 N m).
const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const about = (axis: IAutoMovieVector3, angle: number): IAutoMovieQuaternion => ({
  x: axis.x * Math.sin(angle / 2),
  y: axis.y * Math.sin(angle / 2),
  z: axis.z * Math.sin(angle / 2),
  w: Math.cos(angle / 2),
});
const rigid = (
  position: IAutoMovieVector3,
  center: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = identity,
  spin: IAutoMovieVector3 = zero,
) => ({
  translation: (): IAutoMovieVector3 => position,
  rotation: (): IAutoMovieQuaternion => rotation,
  worldCom: (): IAutoMovieVector3 => center,
  angvel: (): IAutoMovieVector3 => spin,
});
const axis = (name: "x" | "z", maximumTorque: number, reverseTorque?: number): IAutoMoviePhysicalJointAxis => ({
  axis: name,
  minimum: -Math.PI,
  maximum: Math.PI,
  stiffness: 0,
  damping: 0,
  maximumTorque,
  ...(reverseTorque !== undefined ? { reverseTorque } : {}),
  channel: name === "x" ? "flexion" : "abduction",
});
const hipJoint = (side: string, x: number): IAutoMoviePhysicalJoint => ({
  id: `${side}Hip`,
  parent: "pelvis",
  child: `${side}UpperLeg`,
  parentFrame: { position: { x, y: 0, z: 0 }, rotation: identity },
  childFrame: { position: zero, rotation: identity },
  axes: [axis("x", 160, 180), axis("z", 100, 85)],
});
const segment = (bone: string, mass: number): IAutoMoviePhysicalSegment => ({
  bone,
  neutral: { position: zero, rotation: identity },
  mass,
  centerOfMass: zero,
  inertia: { x: 1, y: 1, z: 1 },
  inertiaRotation: identity,
  shapes: [],
});
const profile: Pick<IAutoMoviePhysicalProfile, "joints" | "segments"> = {
  segments: [segment("pelvis", 50), segment("leftUpperLeg", 8), segment("rightUpperLeg", 8)],
  joints: [hipJoint("left", 0.1), hipJoint("right", -0.1)],
};
const limb = (bone: string): IAutoMovieFootfallPattern.ILimb => ({
  bone,
  chain: [bone],
  phase: 0,
  duty: 0.5,
  offset: { forward: 0, left: 0 },
  stride: [{ speed: 0, length: 0 }],
});
const limbs: IAutoMovieFootfallPattern.ILimb[] = [limb("leftUpperLeg"), limb("rightUpperLeg")];
const near = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} against ${expected}`);

describe("preparePhysicalStanceHip", () => {
  const read = preparePhysicalStanceHip({ profile, limbs, stance: limbs });
  const bodies = (pelvis = rigid({ x: 0, y: 1, z: 0 }, { x: 0, y: 1.3, z: 0 })) => [
    pelvis,
    rigid({ x: 0.1, y: 1, z: 0 }, { x: 0.1, y: 0.8, z: 0 }),
    rigid({ x: -0.1, y: 1, z: 0 }, { x: -0.1, y: 0.8, z: 0 }),
  ];
  const forward = { x: 0, y: 0, z: 1 };
  const lateral = { x: 1, y: 0, z: 0 };

  test("holds a forward push with both flexion caps and the trunk about the hips", () => {
    // Torque: 2 min(160, 180). Inertia: 1 + 50 (0.3)^2. Angle: the 0.25 rad range.
    const hip = read({ segments: bodies(), stance: [0, 1], intended: identity })(forward)!;
    near(hip.torque, 320);
    near(hip.inertia, 1 + 50 * 0.09);
    near(hip.angle, 0.25);
    near(hip.rate, 0);
  });

  test("has no strategy across hips spread along the push", () => {
    assert.equal(read({ segments: bodies(), stance: [0, 1], intended: identity })(lateral), undefined);
  });

  test("holds a lateral push on one hip by the lesser abduction cap", () => {
    // About -z: min(100, 85).
    near(read({ segments: bodies(), stance: [0], intended: identity })(lateral)!.torque, 85);
  });

  test("spends the trunk's lean toward the push and reads its rate", () => {
    const pelvis = rigid({ x: 0, y: 1, z: 0 }, { x: 0, y: 1.3, z: 0 }, identity, { x: 0.5, y: 0, z: 0 });
    const hip = read({ segments: bodies(pelvis), stance: [0, 1], intended: about({ x: 1, y: 0, z: 0 }, -0.1) })(forward)!;
    near(hip.angle, 0.25 - 0.1);
    near(hip.rate, 0.5);
  });

  test("has no strategy without a stance hip or a direction", () => {
    assert.equal(read({ segments: [], stance: [0], intended: identity })(forward), undefined);
    assert.equal(read({ segments: bodies(), stance: [0, 1], intended: identity })({ x: 0, y: 1, z: 0 }), undefined);
    assert.equal(read({ segments: bodies(), stance: [], intended: identity })(forward), undefined);
  });
});
