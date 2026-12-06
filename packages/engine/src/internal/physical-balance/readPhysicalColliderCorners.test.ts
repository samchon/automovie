import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPhysicalColliderCorners } from "./readPhysicalColliderCorners";

describe("readPhysicalColliderCorners", () => {
  const transform: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  test("reads a box's eight corners", () => {
    const box: IAutoMoviePhysicalShape = {
      id: "sole",
      kind: "box",
      halfExtents: { x: 1, y: 2, z: 3 },
      material: "solid",
      transform,
    };
    const corners = readPhysicalColliderCorners(box)!;
    assert.equal(corners.length, 8);
    for (const corner of corners) {
      assert.ok(Math.abs(Math.abs(corner.x) - 1) < 1e-12);
      assert.ok(Math.abs(Math.abs(corner.y) - 2) < 1e-12);
      assert.ok(Math.abs(Math.abs(corner.z) - 3) < 1e-12);
    }
    assert.equal(new Set(corners.map((c) => `${Math.sign(c.x)}${Math.sign(c.y)}${Math.sign(c.z)}`)).size, 8);
  });

  test("reads a hull's points", () => {
    const points = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    const hull: IAutoMoviePhysicalShape = { id: "hull", kind: "hull", points, material: "solid", transform };
    const corners = readPhysicalColliderCorners(hull)!;
    assert.equal(corners.length, 4);
    for (const point of points)
      assert.ok(
        corners.some(
          (corner): boolean =>
            Math.hypot(corner.x - point.x, corner.y - point.y, corner.z - point.z) < 1e-12,
        ),
      );
  });

  test("reads no corners for a rounded shape", () => {
    assert.equal(
      readPhysicalColliderCorners({ id: "ball", kind: "sphere", radius: 0.1, material: "solid", transform }),
      undefined,
    );
  });
});
