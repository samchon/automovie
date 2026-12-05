import type {
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineQuaternion as Quaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 as Vector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineBoneIndex, AutoMovieEngineKinematics as K } from "../index";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const REST: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const LEAN: IAutoMovieQuaternion = Quaternion.prepareAxisAngle(
  Vector3.normalize({ x: 0.4, y: 0.2, z: 1 }),
)(35);

/** The reflection of a rotation through the sagittal plane x = 0. */
function mirror(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: q.x, y: -q.y, z: -q.z, w: q.w };
}

/**
 * A four-segment body, mirror-symmetric across x = 0: an anisotropic trunk,
 * a chest above it and two tilted thighs with off-centre masses.
 */
const SEGMENTS: readonly (IAutoMovieResolveCenterOfMass.ISegment & {
  readonly at: IAutoMovieVector3;
  readonly turn: IAutoMovieQuaternion;
})[] = [
  { bone: "hips", mass: 11, point: { x: 0, y: 0.05, z: 0.01 }, inertia: { x: 0.09, y: 0.07, z: 0.05 }, axes: REST, at: { x: 0, y: 1, z: 0 }, turn: REST },
  { bone: "spine", mass: 24, point: { x: 0, y: 0.2, z: -0.02 }, inertia: { x: 0.4, y: 0.3, z: 0.2 }, axes: REST, at: { x: 0, y: 1.2, z: 0 }, turn: { x: 0.1, y: 0, z: 0, w: Math.sqrt(0.99) } },
  { bone: "leftUpperLeg", mass: 8, point: { x: 0.01, y: -0.18, z: 0.02 }, inertia: { x: 0.12, y: 0.03, z: 0.11 }, axes: LEAN, at: { x: 0.1, y: 0.95, z: 0 }, turn: LEAN },
  { bone: "rightUpperLeg", mass: 8, point: { x: -0.01, y: -0.18, z: 0.02 }, inertia: { x: 0.12, y: 0.03, z: 0.11 }, axes: mirror(LEAN), at: { x: -0.1, y: 0.95, z: 0 }, turn: mirror(LEAN) },
];
const MODEL: IAutoMovieResolveCenterOfMass.IModel = {
  mass: SEGMENTS.reduce((sum, { mass }) => sum + mass, 0),
  segments: SEGMENTS.map(({ bone, mass, point, inertia, axes }) => ({ bone, mass, point, inertia, axes })),
};

function posed(): IAutoMovieResolvedBones {
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const { bone, at, turn } of SEGMENTS)
    bones[AutoMovieEngineBoneIndex[bone]] = {
      bone,
      localRotation: turn,
      worldPosition: at,
      worldRotation: turn,
    };
  return bones;
}

/** Every bone turned by `q` about `about`, then moved by `shift`. */
function moved(
  bones: IAutoMovieResolvedBones,
  about: IAutoMovieVector3,
  q: IAutoMovieQuaternion,
  shift: IAutoMovieVector3,
): IAutoMovieResolvedBones {
  return bones.map((bone) =>
    bone === undefined
      ? undefined
      : {
          ...bone,
          worldPosition: Vector3.add(
            Vector3.add(about, Quaternion.rotateVector(q, Vector3.subtract(bone.worldPosition, about))),
            shift,
          ),
          worldRotation: Quaternion.multiply(q, bone.worldRotation),
        },
  );
}

function largest(tensor: readonly (readonly number[])[]): number {
  return Math.max(...tensor.flat().map(Math.abs));
}

describe("whole-body inertia and momentum", () => {
  const inertia = K.prepareResolveAutoMovieMomentumInertia(MODEL);
  const momentum = K.prepareResolveAutoMovieMomentum(MODEL);
  const bones: IAutoMovieResolvedBones = posed();

  test("reads a rigid turn about the centre as I ω with no linear momentum", () => {
    const centre: IAutoMovieVector3 = K.prepareResolveAutoMovieCenterOfMassPlace(MODEL)(bones);
    const axis: IAutoMovieVector3 = Vector3.normalize({ x: 0.3, y: 1, z: -0.5 });
    const dt = 1e-3;
    const turn = Quaternion.prepareAxisAngle(axis);
    // 1 rad/s over 1 ms, half a turn either side of the posed middle.
    const half = (sign: number) => moved(bones, centre, turn((sign * dt * 90) / Math.PI), ZERO);
    const { linear, angular } = momentum(half(-1), half(1), dt);
    const expected: IAutoMovieVector3 = K.prepareApplyAutoMovieMomentumTensor(inertia(bones))(axis);

    // The central difference of a 1 mrad turn is accurate to about 2e-7.
    assert.ok(Vector3.length(Vector3.subtract(angular, expected)) <= 1e-6 * Vector3.length(expected));
    assert.ok(Vector3.length(linear) <= 1e-9);
  });

  test("reads a uniform glide as m v with no angular momentum", () => {
    const v: IAutoMovieVector3 = { x: 0.4, y: -0.3, z: 1.2 };
    const { linear, angular } = momentum(bones, moved(bones, ZERO, REST, Vector3.scale(v, 0.01)), 0.01);
    const p: IAutoMovieVector3 = Vector3.scale(v, MODEL.mass);

    assert.ok(Vector3.length(Vector3.subtract(linear, p)) <= 1e-9 * Vector3.length(p));
    assert.ok(Vector3.length(angular) <= 1e-9);
  });

  test("keeps the tensor under translation and transforms it as R I Rᵀ under rotation", () => {
    const tensor: number[][] = inertia(bones);
    const scale: number = largest(tensor);
    const shifted: number[][] = inertia(moved(bones, ZERO, REST, { x: 3, y: 0, z: -2 }));
    assert.ok(largest(tensor.map((row, i) => row.map((v, j) => v - shifted[i]![j]!))) <= 1e-12 * scale);

    const r: IAutoMovieQuaternion = Quaternion.prepareAxisAngle(Vector3.normalize({ x: 1, y: -2, z: 0.7 }))(73);
    const turned: number[][] = inertia(moved(bones, ZERO, r, ZERO));
    const apply = K.prepareApplyAutoMovieMomentumTensor(tensor);
    const units: IAutoMovieVector3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    for (const [i, unit] of units.entries()) {
      // Column i of R I Rᵀ is R I (Rᵀ e_i).
      const want = Quaternion.rotateVector(r, apply(Quaternion.rotateVector(Quaternion.inverse(r), unit)));
      const got: IAutoMovieVector3 = { x: turned[0]![i]!, y: turned[1]![i]!, z: turned[2]![i]! };
      assert.ok(Vector3.length(Vector3.subtract(want, got)) <= 1e-9 * scale);
    }
  });

  test("has no products of inertia across the plane a symmetric body mirrors in", () => {
    const tensor: number[][] = inertia(bones);
    const scale: number = largest(tensor);

    assert.ok(Math.abs(tensor[0]![1]!) <= 1e-12 * scale);
    assert.ok(Math.abs(tensor[0]![2]!) <= 1e-12 * scale);
    assert.ok(Math.abs(tensor[1]![2]!) > 1e-6 * scale);
  });

  test("sums two boxes' principal moments and their parallel-axis terms", () => {
    // Boxes of 3 kg, 0.2 × 0.1 × 0.4 m, 0.3 m either side of the origin along
    // x, the second turned a quarter about z: m (b² + c²) / 12 per axis.
    const mass = 3;
    const [w, h, d] = [0.2, 0.1, 0.4];
    const box: IAutoMovieVector3 = {
      x: (mass * (h * h + d * d)) / 12,
      y: (mass * (w * w + d * d)) / 12,
      z: (mass * (w * w + h * h)) / 12,
    };
    const quarter: IAutoMovieQuaternion = Quaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
    const model: IAutoMovieResolveCenterOfMass.IModel = {
      mass: 2 * mass,
      segments: [
        { bone: "hips", mass, point: { x: -0.3, y: 0, z: 0 }, inertia: box, axes: REST },
        { bone: "spine", mass, point: { x: 0.3, y: 0, z: 0 }, inertia: box, axes: quarter },
      ],
    };
    const frame: IAutoMovieResolvedBone = { bone: "hips", localRotation: REST, worldPosition: ZERO, worldRotation: REST };
    const pair: (IAutoMovieResolvedBone | undefined)[] = [];
    pair[AutoMovieEngineBoneIndex.hips] = frame;
    pair[AutoMovieEngineBoneIndex.spine] = { ...frame, bone: "spine" };
    const closed: number[][] = [
      [box.x + box.y, 0, 0],
      [0, box.y + box.x + 2 * mass * 0.09, 0],
      [0, 0, 2 * box.z + 2 * mass * 0.09],
    ];
    const tensor: number[][] = K.prepareResolveAutoMovieMomentumInertia(model)(pair);

    for (let i = 0; i < 3; ++i)
      for (let j = 0; j < 3; ++j)
        assert.ok(Math.abs(tensor[i]![j]! - closed[i]![j]!) <= 1e-12, `entry ${i}${j}`);
    assert.throws(() => K.prepareResolveAutoMovieMomentum(model)(pair, pair, 0), /positive interval/);
  });
});
