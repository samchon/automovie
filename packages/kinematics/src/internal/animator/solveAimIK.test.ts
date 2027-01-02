import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieResolvedRig, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { solveAimIK } from "./solveAimIK";

const IDENTITY_ROT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function yawQuat(rad: number): IAutoMovieQuaternion {
  return { x: 0, y: AutoMovieGeometryMath.sin(0.5 * rad), z: 0, w: AutoMovieGeometryMath.cos(0.5 * rad) };
}

describe("solveAimIK", (): void => {
  test("computeCorrection aligns an offset ray exactly through the target and keeps up aligned to pole", (): void => {
    const linkFrame: IAutoMovieRigidTransform = {
      position: { x: 1.0, y: 1.6, z: -0.5 },
      rotation: yawQuat(0.4),
    };
    const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const poleVector: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const offset: IAutoMovieVector3 = { x: 0.12, y: 0.05, z: 0.08 };
    const target: IAutoMovieVector3 = { x: 3.2, y: 2.1, z: 2.4 };

    const result = solveAimIK.computeCorrection({
      linkFrame,
      target,
      forward,
      up,
      poleVector,
      offset,
    });
    assert.equal(result.reached, true);

    const newRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(linkFrame.rotation, result.correction),
    );
    const siteWorld: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      linkFrame.position,
      AutoMovieGeometryQuaternion.rotateVector(newRot, offset),
    );
    const forwardWorld: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(newRot, forward);
    const toTarget: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(target, siteWorld),
    );
    const dotAim: number = AutoMovieGeometryVector3.dot(forwardWorld, toTarget);
    assert.ok(dotAim > 1 - 1e-10, `offset ray missed target: dot=${dotAim}`);

    // Up axis should lie in the (target - origin, pole) half-plane with positive pole projection.
    const upWorld: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(newRot, up);
    assert.ok(AutoMovieGeometryVector3.dot(upWorld, poleVector) > 0);
  });

  test("computeCorrection returns reached=false when target lies inside the perpendicular offset cylinder", (): void => {
    const linkFrame: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: IDENTITY_ROT,
    };
    const result = solveAimIK.computeCorrection({
      linkFrame,
      target: { x: 0.05, y: 0, z: 0.05 },
      forward: { x: 0, y: 0, z: 1 },
      up: { x: 0, y: 1, z: 0 },
      poleVector: { x: 0, y: 1, z: 0 },
      offset: { x: 0.3, y: 0, z: 0 },
    });
    assert.equal(result.reached, false);
    assert.deepEqual(result.correction, IDENTITY_ROT);
  });

  test("supports partial blend weight and roll twist cleanly", (): void => {
    const linkFrame: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: IDENTITY_ROT,
    };
    const half = solveAimIK.computeCorrection({
      linkFrame,
      target: { x: 1, y: 0, z: 0 },
      forward: { x: 0, y: 0, z: 1 },
      up: { x: 0, y: 1, z: 0 },
      poleVector: { x: 0, y: 1, z: 0 },
      weight: 0.5,
    });
    assert.equal(half.reached, true);
    const halfFwd = AutoMovieGeometryQuaternion.rotateVector(half.correction, { x: 0, y: 0, z: 1 });
    // Half of 90 deg is 45 deg: x and z components should match.
    assert.ok(Math.abs(halfFwd.x - halfFwd.z) < 1e-6);

    const twisted = solveAimIK.computeCorrection({
      linkFrame,
      target: { x: 0, y: 0, z: 5 },
      forward: { x: 0, y: 0, z: 1 },
      up: { x: 0, y: 1, z: 0 },
      poleVector: { x: 0, y: 1, z: 0 },
      twistRad: Math.PI / 2,
    });
    assert.equal(twisted.reached, true);
    const upTwisted = AutoMovieGeometryQuaternion.rotateVector(twisted.correction, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(upTwisted.x + 1) < 1e-9 || Math.abs(upTwisted.x - 1) < 1e-9);
    assert.ok(Math.abs(upTwisted.y) < 1e-9);
  });

  test("solves a rig ball joint with offset site within joint limits and verifies via FK", (): void => {
    const rig: IAutoMovieResolvedRig = acceptStaged(
      AutoMovieKinematicsRigAdmission.admit({ rig: TWO_LEGGED_RIG }),
    );
    const armLink: number = rig.links.findIndex(({ id }) => id === "upper-arm");
    assert.ok(armLink >= 0);

    const root: IAutoMovieRigidTransform = {
      position: { x: 0, y: 1.4, z: 0 },
      rotation: IDENTITY_ROT,
    };
    const values: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    const target: IAutoMovieVector3 = { x: -0.5, y: 1.1, z: 1.2 };
    const solved = solveAimIK(rig, root, values, {
      link: armLink,
      target,
      forward: { x: 0, y: -1, z: 0 },
      up: { x: 0, y: 0, z: 1 },
      poleVector: { x: 0, y: 1, z: 0 },
      offset: { x: 0.04, y: -0.1, z: 0.02 },
    });
    assert.equal(solved.reached, true);
    assert.ok(solved.angleErrorRad < 1e-4, `aim FK angle error too large: ${solved.angleErrorRad}`);
    for (let i: number = 0; i < rig.coordinates.length; ++i) {
      const c = rig.coordinates[i]!;
      assert.ok(values[i]! >= c.least - 1e-9 && values[i]! <= c.most + 1e-9);
    }
  });

  test("preserves equivalent orientation (-q), common world translation invariance, weight=0, 180-deg flip, and offset-cylinder boundary", (): void => {
    const linkFrame: IAutoMovieRigidTransform = {
      position: { x: -0.4, y: 1.2, z: 0.7 },
      rotation: yawQuat(0.35),
    };
    const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const poleVector: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const offset: IAutoMovieVector3 = { x: 0.15, y: 0, z: 0.05 };
    const target: IAutoMovieVector3 = { x: 1.8, y: 1.6, z: 2.9 };

    const ref = solveAimIK.computeCorrection({ linkFrame, target, forward, up, poleVector, offset });
    assert.equal(ref.reached, true);

    // Common world translation (+25, -13, +9) and negated equivalent quaternion (-q) produce the same rotation.
    const shift: IAutoMovieVector3 = { x: 25, y: -13, z: 9 };
    const shifted = solveAimIK.computeCorrection({
      linkFrame: {
        position: AutoMovieGeometryVector3.add(linkFrame.position, shift),
        rotation: {
          x: -linkFrame.rotation.x,
          y: -linkFrame.rotation.y,
          z: -linkFrame.rotation.z,
          w: -linkFrame.rotation.w,
        },
      },
      target: AutoMovieGeometryVector3.add(target, shift),
      forward,
      up,
      poleVector,
      offset,
    });
    assert.equal(shifted.reached, true);
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.dot(ref.correction, shifted.correction)) > 1 - 1e-12);

    // Weight = 0 leaves link untouched (exact identity).
    const zeroWeight = solveAimIK.computeCorrection({ linkFrame, target, forward, up, poleVector, offset, weight: 0 });
    assert.deepEqual(zeroWeight.correction, IDENTITY_ROT);

    // 180-degree opposite target (ozz-animation edge case) aims cleanly without NaN.
    const opposite = solveAimIK.computeCorrection({
      linkFrame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT },
      target: { x: 0, y: 0, z: -2 },
      forward,
      up,
      poleVector,
    });
    assert.equal(opposite.reached, true);
    const oppFwd = AutoMovieGeometryQuaternion.rotateVector(opposite.correction, forward);
    assert.ok(Math.abs(oppFwd.z + 1) < 1e-9);

    // Boundary just below vs just above perpendicular offset cylinder radius (r = 0.25).
    const belowCyl = solveAimIK.computeCorrection({
      linkFrame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT },
      target: { x: 0, y: 0, z: 0.249 },
      forward,
      up,
      poleVector,
      offset: { x: 0.25, y: 0, z: 0 },
    });
    assert.equal(belowCyl.reached, false);
    const aboveCyl = solveAimIK.computeCorrection({
      linkFrame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT },
      target: { x: 0, y: 0, z: 0.251 },
      forward,
      up,
      poleVector,
      offset: { x: 0.25, y: 0, z: 0 },
    });
    assert.equal(aboveCyl.reached, true);
  });

  test("solves 1-axis and 2-axis 'axes' joints via FK, enforces joint limits, and handles coincident target", (): void => {
    // Coincident target (target === link position) returns reached=false and identity without NaN.
    const coincident = solveAimIK.computeCorrection({
      linkFrame: { position: { x: 1, y: 2, z: 3 }, rotation: IDENTITY_ROT },
      target: { x: 1, y: 2, z: 3 },
      forward: { x: 0, y: 0, z: 1 },
      up: { x: 0, y: 1, z: 0 },
      poleVector: { x: 0, y: 1, z: 0 },
    });
    assert.equal(coincident.reached, false);
    assert.deepEqual(coincident.correction, IDENTITY_ROT);

    // 1-axis yaw turret + 2-axis pan/tilt gimbal rig.
    const gimbalRig: IAutoMovieResolvedRig = acceptStaged(
      AutoMovieKinematicsRigAdmission.admit({
        rig: {
          type: "rig",
          id: "aim-gimbal",
          links: [
            { id: "base", mass: null, solids: [] },
            { id: "turret", mass: null, solids: [] },
            { id: "head", mass: null, solids: [] },
          ],
          joints: [
            {
              id: "yaw",
              parent: "base",
              child: "turret",
              frame: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY_ROT },
              motion: {
                type: "axes",
                axes: [
                  { id: "spin", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 },
                ],
              },
            },
            {
              id: "panTilt",
              parent: "base",
              child: "head",
              frame: { position: { x: 0, y: 1.5, z: 0 }, rotation: IDENTITY_ROT },
              motion: {
                type: "axes",
                axes: [
                  { id: "yaw", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -80, most: 80 }, rest: 0 },
                  { id: "pitch", motion: "turn", direction: { x: -1, y: 0, z: 0 }, range: { least: -45, most: 45 }, rest: 0 },
                ],
              },
            },
          ],
        },
      }),
    );
    const root: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT };

    // 1-axis turret aims at horizontal target (1, 1, 1) -> exact +45 deg yaw.
    const turretLink: number = gimbalRig.links.findIndex(({ id }) => id === "turret");
    const vals1 = Float64Array.from(gimbalRig.coordinates, ({ rest }) => rest);
    const res1 = solveAimIK(gimbalRig, root, vals1, {
      link: turretLink,
      target: { x: 1, y: 1, z: 1 },
      forward: { x: 0, y: 0, z: 1 },
      up: { x: 0, y: 1, z: 0 },
      poleVector: { x: 0, y: 1, z: 0 },
    });
    assert.equal(res1.reached, true);
    assert.ok(res1.angleErrorRad < 1e-6, `1-axis aim error=${res1.angleErrorRad}`);
    assert.ok(Math.abs(vals1[0]! - 45) < 1e-4, `expected 45 deg yaw, got ${vals1[0]}`);

    // 2-axis pan/tilt gimbal aims accurately at elevated oblique target via Gauss-Newton on SO(3).
    const headLink: number = gimbalRig.links.findIndex(({ id }) => id === "head");
    const vals2 = Float64Array.from(gimbalRig.coordinates, ({ rest }) => rest);
    const res2 = solveAimIK(gimbalRig, root, vals2, {
      link: headLink,
      target: { x: 1.0, y: 2.0, z: 1.5 },
      forward: { x: 0, y: 0, z: 1 },
      up: { x: 0, y: 1, z: 0 },
      poleVector: { x: 0, y: 1, z: 0 },
    });
    assert.equal(res2.reached, true);
    assert.ok(res2.angleErrorRad < 1e-5, `2-axis gimbal aim error=${res2.angleErrorRad}`);
    for (let i: number = 0; i < gimbalRig.coordinates.length; ++i) {
      const c = gimbalRig.coordinates[i]!;
      assert.ok(vals2[i]! >= c.least - 1e-9 && vals2[i]! <= c.most + 1e-9);
    }

    // coupledFollowers leaves specified follower coordinates untouched, and skipVerify skips trailing FK.
    const vals3 = Float64Array.from(gimbalRig.coordinates, ({ rest }) => rest);
    const pitchCoord: number = gimbalRig.links[headLink]!.first + 1;
    vals3[pitchCoord] = 12.5;
    const res3 = solveAimIK(gimbalRig, root, vals3, {
      link: headLink,
      target: { x: 1.0, y: 2.0, z: 1.5 },
      forward: { x: 0, y: 0, z: 1 },
      up: { x: 0, y: 1, z: 0 },
      poleVector: { x: 0, y: 1, z: 0 },
      coupledFollowers: new Set([pitchCoord]),
      skipVerify: true,
    });
    assert.equal(res3.reached, true);
    assert.equal(vals3[pitchCoord], 12.5, "coupled follower coordinate must remain untouched");
    assert.notEqual(vals3[gimbalRig.links[headLink]!.first], 0, "free yaw axis must still solve");
  });
});
