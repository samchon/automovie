import { AutoMovieGeometryJointRomOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointAxes, IAutoMovieJointConstraint, IAutoMoviePose, IAutoMovieSkeleton, IAutoMovieVector3 } from "@automovie/interface";
import { prepareFitDigitToTarget } from "./prepareFitDigitToTarget";

import { prepareSkeletonPoseResolution } from "../kinematics/forward-kinematics/prepareSkeletonPoseResolution";

const ROM_TOLERANCE = AutoMovieGeometryJointRomOperations.ROM_TOLERANCE;

const DIGIT = "leftIndexProximal";
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const RADIAN_PER_DEGREE: number = Math.PI / 180;

function skeleton(
  axes: IAutoMovieJointAxes,
  constraint: IAutoMovieJointConstraint,
): IAutoMovieSkeleton {
  return {
    id: "digit",
    bones: [
      {
        bone: DIGIT,
        parent: null,
        axes,
        constraint,
        rest: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  };
}

function pose(
  rig: IAutoMovieSkeleton,
  flexion: number,
  abduction: number | null,
): IAutoMoviePose {
  return {
    skeleton: rig.id,
    root: null,
    joints: [{ bone: DIGIT, flexion, abduction, twist: null }],
  };
}

function vector(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  tolerance: number,
): void {
  assert.ok(
    Math.hypot(
      actual.x - expected.x,
      actual.y - expected.y,
      actual.z - expected.z,
    ) <= tolerance,
  );
}

describe("prepareFitDigitToTarget", () => {
  test("closes a sub-resolution point gap without extending the joint range", () => {
    const rig: IAutoMovieSkeleton = skeleton(
      { flexion: Z, abduction: Y, twist: X },
      { flexion: { min: 0, max: 90 }, abduction: null, twist: null },
    );
    const fit: ReturnType<typeof prepareFitDigitToTarget> = prepareFitDigitToTarget({
      skeleton: rig,
      bones: [DIGIT],
      effector: { bone: DIGIT, point: X, normal: Z },
      pointTolerance: 1e-6,
    });
    const angle: number = 0.001 * RADIAN_PER_DEGREE;
    const start: IAutoMoviePose = pose(rig, 0, null);
    const target: IAutoMovieVector3 = { x: Math.cos(angle), y: Math.sin(angle), z: 0 };
    vector(fit(start, target).point, target, 1e-6);
    const beyond = fit(start, { ...target, y: -target.y });
    assert.ok(beyond.residual > 1e-6);
    assert.ok(beyond.joints[0]!.flexion! >= 0);
  });

  for (const explicitOrder of [false, true])
    test(
      explicitOrder
        ? "fits in the explicit clinical rotation order"
        : "fits in the default clinical rotation order",
      () => {
        const rig = skeleton(
          {
            flexion: Z,
            abduction: Y,
            twist: X,
            ...(explicitOrder
              ? { rotationOrder: "flexion-abduction-twist" }
              : {}),
          },
          {
            flexion: { min: 0, max: 40 },
            abduction: { min: -30, max: 30 },
            twist: null,
          },
        );
        const restFrames = {
          [DIGIT]: { flexion: { sign: -1, neutral: 10 } },
        } as const;
        const prepared =
          prepareSkeletonPoseResolution(
            rig,
            undefined,
            restFrames,
          );
        const a = 15 * RADIAN_PER_DEGREE;
        const f = -20 * RADIAN_PER_DEGREE;
        const ca = Math.cos(a),
          sa = Math.sin(a),
          cf = Math.cos(f),
          sf = Math.sin(f);
        // Apply the two elemental rotation matrices in each order to the X point and Z normal.
        const point = explicitOrder
          ? { x: cf * ca, y: sf * ca, z: -sa }
          : { x: ca * cf, y: sf, z: -sa * cf };
        const normal = explicitOrder
          ? { x: cf * sa, y: sf * sa, z: ca }
          : { x: sa, y: 0, z: ca };
        for (const frame of [undefined, restFrames]) {
          const read = prepareFitDigitToTarget({
            skeleton: rig,
            bones: [DIGIT],
            rig: prepared,
            restFrames: frame,
            effector: { bone: DIGIT, point: X, normal: Z },
          });
          for (const plane of [false, true]) {
            const found = read(pose(rig, 40, 8), point, normal, plane);
            assert.ok(
              found.joints[0]!.flexion! > 0 && found.joints[0]!.flexion! < 40,
            );
            assert.ok(found.residual <= 5e-4);
            vector(found.point, point, 5e-4);
            vector(found.normal, normal, 5e-4);
          }
        }
      },
    );

  test("turns an opposed normal through a half turn around a fixed effector point", () => {
    const opposite = { x: -1, y: 0, z: 0 };
    for (const min of [0, -180]) {
      const rig = skeleton(
        { flexion: Z, abduction: Y, twist: X },
        { flexion: { min, max: 180 }, abduction: null, twist: null },
      );
      const fit = prepareFitDigitToTarget({
        skeleton: rig,
        bones: [DIGIT],
        effector: { bone: DIGIT, point: Z, normal: X },
      });
      for (const plane of [false, true]) {
        const found = fit(pose(rig, 0, null), Z, opposite, plane);
        const angle = found.joints[0]!.flexion;
        assert.ok(angle !== null && angle >= min && angle <= 180);
        assert.ok(Math.abs(Math.abs(angle) - 180) <= 0.03);
        vector(found.point, Z, 1e-12);
        vector(found.normal, opposite, 5e-4);
      }
    }
  });

  test("uses different optima for point and plane priority on an off-axis effector", () => {
    const rig = skeleton(
      { flexion: Z, abduction: Y, twist: X },
      { flexion: { min: -180, max: 180 }, abduction: null, twist: null },
    );
    const fit = prepareFitDigitToTarget({
      skeleton: rig,
      bones: [DIGIT],
      effector: { bone: DIGIT, point: X, normal: X },
    });
    const opposite = { x: -1, y: 0, z: 0 };
    const start = pose(rig, 0, null);
    const point = fit(start, X, opposite);
    const chord = ROM_TOLERANCE * RADIAN_PER_DEGREE;
    vector(point.point, X, chord);
    vector(point.normal, X, chord);
    assert.ok(point.residual <= chord);
    const plane = fit(start, X, opposite, true);
    const y = Math.sign(plane.joints[0]!.flexion ?? 0);
    const quarter = { x: 0, y, z: 0 };
    assert.ok(Math.abs(plane.residual - 1) <= 5e-4);
    vector(plane.point, quarter, 5e-4);
    vector(plane.normal, quarter, 5e-4);
  });
});
