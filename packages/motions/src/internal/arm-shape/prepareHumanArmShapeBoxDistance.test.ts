import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanArmShapeBoxDistance } from "./prepareHumanArmShapeBoxDistance";

const ID = AutoMovieEngineQuaternion.identity();

describe("prepareHumanArmShapeBoxDistance", () => {
  test("returns -Infinity for non-hull shapes and exact signed box distance for translated/rotated hulls", () => {
    const sphereShape: IAutoMovieMotionHumanArmGeometry.IShape = {
      bone: "hips",
      part: 0,
      pose: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      shape: {
        id: "s",
        kind: "sphere",
        material: "rigid",
        radius: 0.1,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      },
      centre: { x: 0, y: 0, z: 0 },
      radius: 0.1,
    };
    assert.equal(
      prepareHumanArmShapeBoxDistance(sphereShape)({ x: 5, y: 0, z: 0 }),
      -Infinity,
    );

    // Axis-aligned hull spanning [-0.1, 0.1] x [-0.2, 0.2] x [-0.3, 0.3], placed at (1, 0, 0).
    const hullShape: IAutoMovieMotionHumanArmGeometry.IShape = {
      bone: "hips",
      part: 1,
      pose: { position: { x: 1, y: 0, z: 0 }, rotation: ID },
      shape: {
        id: "h",
        kind: "hull",
        material: "rigid",
        points: [
          { x: -0.1, y: -0.2, z: -0.3 },
          { x: 0.1, y: 0.2, z: 0.3 },
        ],
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      },
      centre: { x: 1, y: 0, z: 0 },
      radius: 0.4,
    };
    const dist = prepareHumanArmShapeBoxDistance(hullShape);
    // Centre (1, 0, 0): nearest face is x = +-0.1 -> signed distance = -0.1 - 1e-12.
    assert.ok(nclose(dist({ x: 1, y: 0, z: 0 }), -0.1, 1e-9));
    // Outside along +X at (1.4, 0, 0): distance = 0.3.
    assert.ok(nclose(dist({ x: 1.4, y: 0, z: 0 }), 0.3, 1e-9));
    // Outside corner (1.4, 0.6, 0): dx = 0.3, dy = 0.4 -> hypot = 0.5.
    assert.ok(nclose(dist({ x: 1.4, y: 0.6, z: 0 }), 0.5, 1e-9));
  });

  test("matches direct quaternion-inverse unturn bit-for-bit under combined pose and shape-transform rotations and precomputed hullBox", () => {
    const poseRot = AutoMovieEngineQuaternion.normalize({ x: 0.3, y: -0.5, z: 0.4, w: 0.7 });
    const shapeRot = AutoMovieEngineQuaternion.normalize({ x: -0.2, y: 0.6, z: -0.3, w: 0.7 });
    const posePos = { x: 1.25, y: -0.75, z: 2.5 };
    const shapePos = { x: -0.15, y: 0.35, z: -0.2 };
    const points = [
      { x: -0.12, y: -0.22, z: -0.32 },
      { x: 0.18, y: 0.28, z: 0.38 },
      { x: 0.05, y: -0.1, z: 0.15 },
    ];
    const hullBox = Float64Array.of(-0.12, -0.22, -0.32, 0.18, 0.28, 0.38);

    const shapeWithBox: IAutoMovieMotionHumanArmGeometry.IShape = {
      bone: "chest",
      part: 2,
      pose: { position: posePos, rotation: poseRot },
      shape: {
        id: "rotated-hull",
        kind: "hull",
        material: "rigid",
        points,
        transform: { position: shapePos, rotation: shapeRot },
      },
      hullBox,
      centre: posePos,
      radius: 0.6,
    };
    const shapeComputed: IAutoMovieMotionHumanArmGeometry.IShape = {
      ...shapeWithBox,
      hullBox: undefined,
    };

    const readPrecomputed = prepareHumanArmShapeBoxDistance(shapeWithBox);
    const readComputed = prepareHumanArmShapeBoxDistance(shapeComputed);

    const invPoseRot = { x: -poseRot.x, y: -poseRot.y, z: -poseRot.z, w: poseRot.w };
    const invShapeRot = { x: -shapeRot.x, y: -shapeRot.y, z: -shapeRot.z, w: shapeRot.w };
    const reference = (p: { x: number; y: number; z: number }): number => {
      const inSeg = AutoMovieEngineQuaternion.rotateVector(invPoseRot, {
        x: p.x - posePos.x,
        y: p.y - posePos.y,
        z: p.z - posePos.z,
      });
      const local = AutoMovieEngineQuaternion.rotateVector(invShapeRot, {
        x: inSeg.x - shapePos.x,
        y: inSeg.y - shapePos.y,
        z: inSeg.z - shapePos.z,
      });
      const dx: number = Math.max(hullBox[0]! - local.x, local.x - hullBox[3]!);
      const dy: number = Math.max(hullBox[1]! - local.y, local.y - hullBox[4]!);
      const dz: number = Math.max(hullBox[2]! - local.z, local.z - hullBox[5]!);
      const face: number = Math.max(dx, dy, dz);
      if (face <= 0) return face - 1e-12;
      const x: number = Math.max(0, dx);
      const y: number = Math.max(0, dy);
      const z: number = Math.max(0, dz);
      return Math.sqrt(x * x + y * y + z * z) - 1e-12;
    };

    const queries = [
      posePos,
      { x: -0, y: -0, z: -0 },
      { x: 1.5, y: -0.4, z: 2.3 },
      { x: 3.1, y: 1.2, z: -0.9 },
      { x: 1.1, y: -0.6, z: 2.4 },
    ];
    for (const q of queries) {
      const want: number = reference(q);
      const gotPre: number = readPrecomputed(q);
      const gotComp: number = readComputed(q);
      assert.ok(Object.is(gotPre, want), `precomputed mismatch for (${q.x},${q.y},${q.z}): ${gotPre} vs ${want}`);
      assert.ok(Object.is(gotComp, want), `computed mismatch for (${q.x},${q.y},${q.z}): ${gotComp} vs ${want}`);
    }
  });
});
