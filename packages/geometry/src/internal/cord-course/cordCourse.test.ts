import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryCordCourseOperations as Cord } from "../../index";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("AutoMovieGeometryCordCourseOperations", (): void => {
  test("cordCourse extracts an open centerline from capsules and flags flat strap boxes", (): void => {
    const capsules: readonly IAutoMoviePhysicalShape[] = [
      {
        kind: "capsule",
        id: "seg0",
        material: "rope",
        transform: { position: { x: 0, y: 0.5, z: 0 }, rotation: STILL.rotation },
        radius: 0.02,
        halfLength: 0.5,
      },
      {
        kind: "capsule",
        id: "seg1",
        material: "rope",
        transform: { position: { x: 0, y: 1.5, z: 0 }, rotation: STILL.rotation },
        radius: 0.015,
        halfLength: 0.5,
      },
    ];
    const rope = Cord.cordCourse(capsules);
    assert.ok(rope !== null);
    assert.equal(rope.closed, false);
    assert.equal(rope.corners.length, 3);
    assert.equal(rope.radius, 0.02);
    assert.equal(rope.thinnest, 0.015);
    assert.equal(rope.flat, null);

    const strap = Cord.cordCourse([
      {
        kind: "box",
        id: "strap0",
        material: "leather",
        transform: STILL,
        halfExtents: { x: 0.04, y: 0.5, z: 0.004 },
      },
    ]);
    assert.ok(strap !== null && strap.flat !== null);
    assert.ok(Math.abs(strap.flat[0]!.thickness - 0.008) < 1e-12);
    assert.ok(Math.abs(strap.flat[0]!.stiffer - 100) < 1e-9);

    assert.equal(
      Cord.cordCourse([
        { kind: "sphere", id: "ball0", material: "ball", transform: STILL, radius: 0.1 },
      ]),
      null,
    );
  });

  test("cordSection detects isotropic square vs anisotropic rectangular cross sections", (): void => {
    const square = Cord.cordSection(
      [
        { x: -1, y: 0, z: -1 },
        { x: 1, y: 0, z: -1 },
        { x: 1, y: 0, z: 1 },
        { x: -1, y: 0, z: 1 },
      ],
      { x: 0, y: 1, z: 0 },
    );
    assert.ok(square !== null);
    assert.equal(square.flat, null);

    const rect = Cord.cordSection(
      [
        { x: -2, y: 0, z: -0.5 },
        { x: 2, y: 0, z: -0.5 },
        { x: 2, y: 0, z: 0.5 },
        { x: -2, y: 0, z: 0.5 },
      ],
      { x: 0, y: 1, z: 0 },
    );
    assert.ok(rect !== null && rect.flat !== null);
    assert.ok(Math.abs(rect.flat.thickness - 1) < 1e-12);
    assert.ok(Math.abs(rect.flat.stiffer - 16) < 1e-9);
  });
});
