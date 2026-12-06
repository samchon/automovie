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
import { preparePhysicalStanceHipRoom } from "./preparePhysicalStanceHipRoom";

// A pelvis on two hips 0.2 m apart, its mass 0.3 m above them; each hip
// flexes about x (160 / 180 N m) and abducts about z (100 / 85 N m).
const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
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

describe("preparePhysicalStanceHipRoom", () => {
  const room = preparePhysicalStanceHipRoom({ profile, stance: limbs });
  const segments = [rigid({ x: 0, y: 1, z: 0 }, zero)];
  // The left hip at (0.1, 1, 0): a foot 0.1 m ahead under it gives
  // (p - o) x y = (-0.1, 0, 0), so a force f takes 0.1 f N m about +x.
  const ahead = (force: number) => room({ segments, stance: [{ limb: 0, point: { x: 0.1, y: 0, z: 0.1 }, force }] });

  test("leaves each axis its cap on the turned side less the foot's torque", () => {
    near(ahead(100)({ x: 1, y: 0, z: 0 }), 160 - 10);
    near(ahead(100)({ x: 0, y: 0, z: 1 }), 85);
    near(ahead(100)({ x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }), (150 + 85) * Math.SQRT1_2);
  });

  test("reads the reverse cap for the opposite torque", () => {
    const behind = room({ segments, stance: [{ limb: 0, point: { x: 0.1, y: 0, z: -0.1 }, force: 100 }] });
    near(behind({ x: 1, y: 0, z: 0 }), 180 - 10);
  });

  test("leaves no room once the foot takes the whole cap", () => {
    near(ahead(2000)({ x: 1, y: 0, z: 0 }), 0);
  });

  test("sums the stance hips and skips one without its parent", () => {
    const both = room({
      segments,
      stance: [
        { limb: 0, point: { x: 0.1, y: 0, z: 0 }, force: 0 },
        { limb: 1, point: { x: -0.1, y: 0, z: 0 }, force: 0 },
      ],
    });
    near(both({ x: 1, y: 0, z: 0 }), 2 * 180);
    near(room({ segments: [], stance: [{ limb: 0, point: zero, force: 0 }] })({ x: 1, y: 0, z: 0 }), 0);
  });
});
