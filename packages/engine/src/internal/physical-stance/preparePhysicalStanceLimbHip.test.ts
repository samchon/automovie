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
import { preparePhysicalStanceLimbHip } from "./preparePhysicalStanceLimbHip";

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

describe("preparePhysicalStanceLimbHip", () => {
  const nearVector = (actual: IAutoMovieVector3, expected: IAutoMovieVector3): void => {
    near(actual.x, expected.x);
    near(actual.y, expected.y);
    near(actual.z, expected.z);
  };

  test("places the hip at the parent's frame with its capped axes", () => {
    const hip = preparePhysicalStanceLimbHip(profile, limbs[0]!)([rigid({ x: 0, y: 1, z: 0 }, zero)])!;
    nearVector(hip.pivot, { x: 0.1, y: 1, z: 0 });
    assert.deepEqual(
      hip.axes.map(({ maximum, reverse, held }) => [maximum, reverse, held]),
      [
        [160, 180, 160],
        [100, 85, 85],
      ],
    );
    nearVector(hip.axes[0]!.axis, { x: 1, y: 0, z: 0 });
    nearVector(hip.axes[1]!.axis, { x: 0, y: 0, z: 1 });
  });

  test("turns the pivot and the axes with the parent", () => {
    // A quarter turn about +y carries +x to -z and +z to +x.
    const hip = preparePhysicalStanceLimbHip(profile, limbs[0]!)([
      rigid({ x: 0, y: 1, z: 0 }, zero, about({ x: 0, y: 1, z: 0 }, Math.PI / 2)),
    ])!;
    near(hip.pivot.x, 0);
    near(hip.pivot.z, -0.1);
    near(hip.axes[0]!.axis.z, -1);
    near(hip.axes[1]!.axis.x, 1);
  });

  test("caps a one-sided axis by its forward torque both ways", () => {
    const single = { ...profile, joints: [{ ...hipJoint("left", 0.1), axes: [axis("x", 70)] }] };
    const hip = preparePhysicalStanceLimbHip(single, limbs[0]!)([rigid(zero, zero)])!;
    assert.deepEqual([hip.axes[0]!.maximum, hip.axes[0]!.reverse, hip.axes[0]!.held], [70, 70, 70]);
  });

  test("has no hip without its joint or its parent body", () => {
    assert.equal(preparePhysicalStanceLimbHip(profile, limb("pelvis"))([rigid(zero, zero)]), undefined);
    assert.equal(preparePhysicalStanceLimbHip(profile, limbs[0]!)([]), undefined);
  });
});
