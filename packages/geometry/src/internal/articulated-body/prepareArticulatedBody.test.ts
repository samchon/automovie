import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryQuaternion as Q } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { DEFAULT_HUMANOID_ROM } from "../humanoid-rom/DEFAULT_HUMANOID_ROM";
import { HUMANOID_REST_FRAMES } from "../humanoid-rom/HUMANOID_REST_FRAMES";
import { prepareScanJointRom } from "../joint-rom/prepareScanJointRom";
import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";
import { prepareArticulatedBody } from "./prepareArticulatedBody";

const TILT = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });
const link = (bone: AutoMovieHumanoidBone, parent: AutoMovieHumanoidBone | null,
  x: number, y: number, z: number, tilt: number = 0): IAutoMovieBone => ({
  bone, parent, constraint: DEFAULT_HUMANOID_ROM[bone] ?? null,
  rest: { translation: { x, y, z }, rotation: TILT(tilt), scale: { x: 1, y: 1, z: 1 } },
});
// The rest frames hold for a T-pose, the pose the humanoid angles are read in.
const SKELETON: IAutoMovieSkeleton = {
  id: "body",
  bones: [
    link("hips", null, 0, 0.95, 0.01), link("spine", "hips", 0, 0.12, 0), link("chest", "spine", 0, 0.14, 0, 3),
    link("leftShoulder", "chest", 0.04, 0.2, 0), link("leftUpperArm", "leftShoulder", 0.14, 0, 0),
    link("leftLowerArm", "leftUpperArm", 0.29, 0, 0), link("leftHand", "leftLowerArm", 0.26, 0, 0),
    link("rightUpperLeg", "hips", -0.09, -0.05, 0), link("rightLowerLeg", "rightUpperLeg", 0, -0.42, 0),
    link("rightFoot", "rightLowerLeg", 0, -0.41, 0),
  ],
};
const SEGMENTS = [
  { bone: "hips", mass: 11, centre: { x: 0, y: 0.04, z: 0 } },
  { bone: "chest", mass: 25, centre: { x: 0, y: 0.1, z: 0.02 } },
  { bone: "leftUpperArm", mass: 2, centre: { x: 0.13, y: 0, z: 0 } },
  { bone: "leftLowerArm", mass: 1.2, centre: { x: 0.11, y: 0, z: 0 } },
  { bone: "leftHand", mass: 0.4, centre: { x: 0.07, y: 0, z: 0 } },
  { bone: "rightUpperLeg", mass: 9, centre: { x: 0, y: -0.18, z: 0 } },
  { bone: "rightLowerLeg", mass: 3, centre: { x: 0, y: -0.18, z: 0 } },
  { bone: "rightFoot", mass: 1, centre: { x: 0, y: -0.03, z: 0.06 } },
] as const;
const BONES = new Set(SKELETON.bones.map(({ bone }) => bone));
const body = prepareArticulatedBody({
  skeleton: SKELETON, jointAxes: HUMANOID_JOINT_AXES, restFrames: HUMANOID_REST_FRAMES, bones: BONES,
  constraint: (bone) => DEFAULT_HUMANOID_ROM[bone] ?? null, segments: SEGMENTS, stride: 0.83,
});
const resolve = prepareResolvePose(SKELETON, HUMANOID_JOINT_AXES, HUMANOID_REST_FRAMES);

const ROOT: IAutoMovieRigidTransform = {
  position: { x: 0.4, y: 0.1, z: -1.2 }, rotation: Q.prepareAxisAngle(V.normalize({ x: 0.2, y: 1, z: -0.3 }))(35),
};
const joint = (bone: AutoMovieHumanoidBone, flexion: number, abduction: number, twist: number): IAutoMovieJointPose =>
  ({ bone, flexion, abduction, twist });
const POSE: readonly IAutoMovieJointPose[] = [
  joint("spine", 12, -4, 7), joint("chest", 5, 3, -6), joint("leftShoulder", 4, 6, 0),
  joint("leftUpperArm", 40, 70, 12), { bone: "leftLowerArm", flexion: 65, abduction: null, twist: 20 },
  joint("leftHand", 15, -8, 0), joint("rightUpperLeg", 70, 22, 11),
  { bone: "rightLowerLeg", flexion: 80, abduction: null, twist: null }, joint("rightFoot", 8, 3, 0),
];
const LOCAL: IAutoMovieVector3 = { x: 0.03, y: -0.05, z: 0.08 };

const changes = (() => {
  let state: number = 7;
  return (size: number): Float64Array => Float64Array.from({ length: body.count }, () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return size * (state / 2147483648 - 1);
  });
})();
/** World place of LOCAL on every bone, by the shared pose resolution. */
const places = (root: IAutoMovieRigidTransform, joints: readonly IAutoMovieJointPose[]) =>
  new Map(resolve({ skeleton: SKELETON.id, joints: [...joints],
    root: { translation: root.position, rotation: root.rotation, scale: { x: 1, y: 1, z: 1 } } })
    .map(({ bone, worldPosition, worldRotation }) => [bone, V.add(worldPosition, Q.rotateVector(worldRotation, LOCAL))]));
const near = (actual: number, expected: number, tolerance: number, message: string): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} against ${expected}`);

describe("prepareArticulatedBody", () => {
  it("shows its reference at no change, and publishes the pose that any change shows", () => {
    const pose = body.open();
    pose.refer(ROOT, POSE);
    for (const size of [0, 0.05, 0.3]) {
      pose.move(changes(size), 0);
      const expected = size === 0 ? places(ROOT, POSE) : places(pose.root(), pose.joints());
      for (const bone of BONES)
        near(V.length(V.subtract(pose.point(bone, LOCAL), expected.get(bone)!)), 0, 1e-9, `${bone} at ${size}`);
    }
  });

  it("reads back the change that takes the reference to a pose", () => {
    const pose = body.open();
    pose.refer(ROOT, POSE);
    const change = changes(0.2);
    pose.move(change, 0);
    const found: Float64Array = new Float64Array(body.count);
    pose.toward(pose.root(), pose.joints(), found);
    for (const [i, value] of change.entries()) near(found[i]!, value, 1e-9, `variable ${i}`);
  });

  it("weighs a joint by the mass it carries", () => {
    const scale = (bone: AutoMovieHumanoidBone): number =>
      body.scales[body.variables.findIndex((variable) => variable.bone === bone)]!;
    const { flexion } = DEFAULT_HUMANOID_ROM.leftHand!;
    near(scale("leftHand"), (flexion!.max - flexion!.min) / 2 / Math.sqrt(0.4 / 52.6), 1e-9, "hand");
    assert.equal(body.scales[0], 0.83);
  });

  it("differentiates points, turns, the mass centre and ranges exactly", () => {
    const pose = body.open();
    pose.refer(ROOT, POSE);
    const along = V.normalize({ x: 0.3, y: -0.7, z: 0.5 });
    for (const size of [0, 0.2]) {
      const at = changes(size);
      const width: number = body.count;
      const read = (point: Float64Array) => {
        pose.move(point, 0);
        const limits = new Float64Array(body.ranges.length);
        pose.range(1, limits, 0);
        return [V.dot(along, pose.point("leftHand", LOCAL)), V.dot(along, pose.point("rightFoot", LOCAL)),
          V.dot(along, pose.centre()), ...limits];
      };
      pose.move(at, 0);
      const rows = new Float64Array(width * (3 + body.ranges.length));
      pose.pointSlope("leftHand", pose.point("leftHand", LOCAL), along, 1, rows, 0);
      pose.pointSlope("rightFoot", pose.point("rightFoot", LOCAL), along, 1, rows, width);
      pose.centreSlope(along, 1, rows, 2 * width);
      pose.rangeSlope(1, rows, 3 * width, width);
      const turned = new Float64Array(width);
      pose.turnSlope("leftHand", along, 1, turned, 0);
      const before = pose.frame("leftHand").rotation;
      for (let i: number = 0; i < width; ++i) {
        const step: number = 1e-5;
        const up = Float64Array.from(at), down = Float64Array.from(at);
        up[i]! += step;
        down[i]! -= step;
        const high = read(up);
        const after = pose.frame("leftHand").rotation;
        const low = read(down);
        for (let r: number = 0; r < high.length; ++r)
          near(rows[r * width + i]!, (high[r]! - low[r]!) / (2 * step), 2e-4 * (1 + Math.abs(rows[r * width + i]!)),
            `row ${r} (${JSON.stringify(body.ranges[r - 3])}) by ${JSON.stringify(body.variables[i])} at ${size}`);
        const relative = Q.multiply(after, { x: -before.x, y: -before.y, z: -before.z, w: before.w });
        near(turned[i]!, 2 * V.dot(along, relative) * Math.sign(relative.w) / step * 180 / Math.PI,
          2e-3 * (1 + Math.abs(turned[i]!)), `turn by ${JSON.stringify(body.variables[i])}`);
      }
    }
  });

  it("bends its points, turns and mass centre as the slopes change", () => {
    const pose = body.open();
    pose.refer(ROOT, POSE);
    const force = { x: 0.4, y: -1.3, z: 0.8 };
    const width: number = body.count;
    // Rotation vectors start at zero here, where their own turns are exact.
    const at = changes(0.2);
    for (const from of body.turns) at.fill(0, from, from + 3);
    pose.move(at, 0);
    const point = new Float64Array(width * width), centre = new Float64Array(width * width), turn = new Float64Array(width * width);
    pose.pointBend("leftHand", pose.point("leftHand", LOCAL), force, 2, point, 0, width);
    pose.centreBend(force, 2, centre, 0, width);
    pose.turnBend("leftHand", force, 2, turn, 0, width);
    const before = pose.frame("leftHand").rotation;
    /** The turn of the hand about the force since the start, in degrees. */
    const turned = (): number => {
      const { x, y, z, w } = Q.multiply(pose.frame("leftHand").rotation, { x: -before.x, y: -before.y, z: -before.z, w: before.w });
      const sine: number = Math.hypot(x, y, z);
      return sine === 0 ? 0 : 2 * Math.asin(sine) / sine * Math.sign(w) * V.dot(force, { x, y, z }) * 180 / Math.PI;
    };
    const step: number = 1e-5;
    const slopes = (change: Float64Array): readonly [Float64Array, Float64Array] => {
      pose.move(change, 0);
      const first = new Float64Array(width), second = new Float64Array(width);
      pose.pointSlope("leftHand", pose.point("leftHand", LOCAL), force, 2, first, 0);
      pose.centreSlope(force, 2, second, 0);
      return [first, second];
    };
    for (let i: number = 0; i < width; ++i) {
      const up = Float64Array.from(at), down = Float64Array.from(at);
      up[i]! += step;
      down[i]! -= step;
      const high = slopes(up), low = slopes(down);
      for (let j: number = 0; j < width; ++j) for (const [k, matrix] of [point, centre].entries())
        near(matrix[i * width + j]!, (high[k]![j]! - low[k]![j]!) / (2 * step), 1e-5, `${k ? "centre" : "point"} by ${i} and ${j}`);
    }
    // Along any straight change the turn is its slope and half of its curvature.
    for (let trial: number = 0; trial < 5; ++trial) {
      const way = changes(1);
      const read = (size: number): number => {
        pose.move(at.map((value, i) => value + size * way[i]!), 0);
        return 2 * turned();
      };
      const size: number = 1e-3;
      const curved: number = (read(size) + read(-size)) / (size * size);
      let expected: number = 0;
      for (let i: number = 0; i < width; ++i) for (let j: number = 0; j < width; ++j)
        expected += turn[i * width + j]! * way[i]! * way[j]!;
      near(expected, curved, 0.02 * (1 + Math.abs(curved)), `turn ${trial}`);
    }
  });

  it("agrees with the shared range check on which joint is inside", () => {
    const pose = body.open();
    pose.refer(ROOT, POSE);
    let outside: number = 0;
    for (let trial: number = 0; trial < 60; ++trial) {
      pose.move(changes(0.04 + trial / 100), 0);
      const limits = new Float64Array(body.ranges.length);
      pose.range(1, limits, 0);
      for (const shown of pose.joints()) {
        const constraint = DEFAULT_HUMANOID_ROM[shown.bone];
        const own = body.ranges.flatMap(({ bone }, i) => bone === shown.bone ? [limits[i]!] : []);
        if (!constraint || own.length === 0) continue;
        const most: number = Math.max(...own);
        if (Math.abs(most) < 0.01) continue;
        let excess: number = 0;
        prepareScanJointRom(shown.bone, constraint)(shown, (_axis, _actual, value) => { excess = Math.max(excess, value); });
        assert.equal(most > 0, excess > 1e-6, `${shown.bone} of trial ${trial}: ${most} against ${excess}`);
        if (most > 0) ++outside;
      }
    }
    assert.ok(outside > 20);
  });
});
