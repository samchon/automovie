import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { ILocated } from "../../arm-trajectory/human-arm-trajectory-pairs/ILocated";
import type { IHumanArmSurfaceLiftReading } from "./IHumanArmSurfaceLiftReading";
import { prepareHumanArmSurfaceLift } from "./prepareHumanArmSurfaceLift";

function sphereShape(radius: number): IAutoMovieMotionHumanArmGeometry.IShape {
  const identity = AutoMovieEngineQuaternion.identity();
  return {
    bone: "box:body",
    part: 0,
    pose: {
      position: { x: 0, y: 0, z: 0 },
      rotation: identity,
    },
    shape: {
      id: "ball",
      kind: "sphere",
      material: "rigid",
      radius,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    },
    centre: { x: 0, y: 0, z: 0 },
    radius,
  };
}

describe("prepareHumanArmSurfaceLift", () => {
  test("returns undefined when the located site lacks a surface normal or shape", () => {
    const bare: ILocated = {
      point: { x: 0, y: 0.2, z: 0 },
      gap: (): number => 0,
      normalAt: (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 }),
    };
    const read: (contact: IAutoMovieVector3) => IHumanArmSurfaceLiftReading | undefined =
      prepareHumanArmSurfaceLift(bare);
    assert.equal(read({ x: 0, y: 0.3, z: 0 }), undefined);
  });

  test("measures positive clearance on the authored outward side and negative crossing deficit from the far side", () => {
    const radius: number = 0.2;
    const located: ILocated = {
      point: { x: 0, y: radius, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
      shape: sphereShape(radius),
      height: 0,
      gap: (p: IAutoMovieVector3): number =>
        AutoMovieEngineVector3.length(p) - radius,
      normalAt: (p: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.normalize(p),
    };
    const read: (contact: IAutoMovieVector3) => IHumanArmSurfaceLiftReading | undefined =
      prepareHumanArmSurfaceLift(located);

    const outward: IHumanArmSurfaceLiftReading | undefined = read({
      x: 0,
      y: 0.35,
      z: 0,
    });
    assert.ok(outward !== undefined);
    assert.ok(Math.abs(outward.metres - 0.15) < 1e-6);
    assert.ok(Math.abs(outward.normal.y - 1) < 1e-6);

    const farSide: IHumanArmSurfaceLiftReading | undefined = read({
      x: 0,
      y: -0.35,
      z: 0,
    });
    assert.ok(farSide !== undefined);
    const expectedDeficit: number = -(radius - -0.35);
    assert.ok(
      Math.abs(farSide.metres - expectedDeficit) <=
        HUMAN_ARM_TRAJECTORY_TOLERANCE / 100,
    );
    assert.deepEqual(farSide.normal, { x: 0, y: 1, z: 0 });
  });

  /**
   * On a unit sphere the allowed side follows the surface, not the site's
   * normal: the 3–4–5 point at (0.6, 0.8) lies lower along the site's normal
   * yet has zero lift. A site held 1/8 m above the face reads the opposite
   * point at (0, −1.25) as 2.375 m short of the authored face.
   */
  test("follows the sphere's tangent disc and reads a raised site's far side through it", () => {
    const located: ILocated = {
      point: { x: 0, y: 1, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
      shape: sphereShape(1),
      gap: (p: IAutoMovieVector3): number => AutoMovieEngineVector3.length(p) - 1,
      normalAt: (p: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.normalize(p),
    };
    // Two products, a sum and a square root on the unit 3–4–5 triangle.
    const tangent: IHumanArmSurfaceLiftReading | undefined =
      prepareHumanArmSurfaceLift(located)({ x: 0.6, y: 0.8, z: 0 });
    assert.ok(tangent !== undefined);
    assert.ok(Math.abs(tangent.metres) <= 4 * Number.EPSILON);

    const behind: IHumanArmSurfaceLiftReading | undefined =
      prepareHumanArmSurfaceLift({
        ...located,
        point: { x: 0, y: 1.125, z: 0 },
        height: 1 / 8,
      })({ x: 0, y: -1.25, z: 0 });
    assert.ok(behind !== undefined);
    assert.deepEqual(behind.normal, { x: 0, y: 1, z: 0 });
    assert.ok(-behind.metres >= 2.375);
    assert.ok(-behind.metres - 2.375 <= HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000);
  });
});
