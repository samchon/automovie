import { AutoMovieGeometryMath as MathEngine } from "./AutoMovieGeometryMath";
import { AutoMovieGeometryMatrix4 as Matrix4 } from "./AutoMovieGeometryMatrix4";
import { AutoMovieGeometryRigidTransform as Frame } from "./AutoMovieGeometryRigidTransform";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

describe("rigid frame placement", () => {
  const quarterTurn = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

  test("composes a child and recovers either frame from independent world coordinates", () => {
    const parent: IAutoMovieRigidTransform = { position: { x: 0, y: 1, z: 0 }, rotation: quarterTurn };
    const rx = Math.sin(Math.PI / 12);
    const rw = Math.cos(Math.PI / 12);
    const child: IAutoMovieRigidTransform = {
      position: { x: 1, y: 0, z: 0 }, rotation: { x: rx, y: 0, z: 0, w: rw },
    };
    const world: IAutoMovieRigidTransform = {
      position: { x: 0, y: 1, z: -1 },
      rotation: { x: rx * Math.SQRT1_2, y: rw * Math.SQRT1_2, z: -rx * Math.SQRT1_2, w: rw * Math.SQRT1_2 },
    };
    frameNear(Frame.prepareCompose(parent)(child), world);
    frameNear(Frame.prepareRelative(parent)(world), child);
    frameNear(Frame.prepareParent(child)(world), parent);
    const inverse = Frame.inverse(world);
    near(Frame.preparePoint(inverse)(world.position), { x: 0, y: 0, z: 0 });
    frameNear(Frame.prepareCompose(world)(inverse), {
      position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    const bone = Frame.bone({ worldPosition: world.position, worldRotation: world.rotation });
    assert.equal(bone.position, world.position);
    assert.equal(bone.rotation, world.rotation);
  });

  test("reads live translation for points and leaves directions translation-free", () => {
    const frame: IAutoMovieRigidTransform = {
      position: { x: 1, y: 2, z: 3 }, rotation: quarterTurn,
    };
    const local = { x: 2, y: 0, z: 0 };
    const world = { x: 1, y: 2, z: 1 };
    const direction = { x: 0, y: 0, z: -2 };
    const place = Frame.preparePoint(frame);
    const first = place(local);
    near(first, world);
    near(Frame.prepareLocalPoint(frame)(world), local);
    near(Frame.prepareDirection(frame)(local), direction);
    near(Frame.prepareLocalDirection(frame)(direction), local);
    first.x = 20;
    frame.position.x = 4;
    near(place(local), { x: 4, y: 2, z: 1 });
    assert.equal(first.x, 20);
    assert.deepEqual(local, { x: 2, y: 0, z: 0 });
    assert.deepEqual(Matrix4.transformDirection(
      [2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 5, 5, 1],
      { x: 1, y: 1, z: 1 },
    ), { x: 2, y: 1, z: 1 });
  });

  test("blends frames as a skin blends its joints", () => {
    const still: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const screw: IAutoMovieRigidTransform = { position: { x: 0, y: 4, z: 0 }, rotation: quarterTurn };
    // One frame alone and equal frames stay what they are, whatever the weights sum to.
    frameNear(Frame.blend([screw], [3]), screw);
    frameNear(Frame.blend([screw, still, screw], [1, 0, 2]), screw);
    // Half of a screw is half its turn and half its slide.
    frameNear(Frame.blend([still, screw], [0.5, 0.5]), {
      position: { x: 0, y: 2, z: 0 },
      rotation: { x: 0, y: Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) },
    });
    // A rotation and its negative are one turn.
    const other: IAutoMovieRigidTransform = {
      position: screw.position,
      rotation: { x: -0, y: -Math.SQRT1_2, z: -0, w: -Math.SQRT1_2 },
    };
    frameNear(Frame.blend([still, other], [0.5, 0.5]), Frame.blend([still, screw], [0.5, 0.5]));
    // Half a turn about a point keeps the point.
    const pivot = { x: 1, y: 2, z: 3 };
    const turned = Frame.prepareDirection(screw)(pivot);
    const about: IAutoMovieRigidTransform = {
      position: { x: pivot.x - turned.x, y: pivot.y - turned.y, z: pivot.z - turned.z },
      rotation: quarterTurn,
    };
    for (const share of [0.1, 0.5, 0.8])
      near(Frame.preparePoint(Frame.blend([still, about], [1 - share, share]))(pivot), pivot);
  });

  test("bounds rotated, translated and mirrored boxes using their extrema", () => {
    const bounds = MathEngine.prepareTransformedBoxBounds({
      min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 2, z: 3 },
    });
    for (const [matrix, min, max] of [
      [[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 10, 0, 0, 1], { x: 10, y: 0, z: 0 }, { x: 11, y: 2, z: 3 }],
      [[0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], { x: -2, y: 0, z: 0 }, { x: 0, y: 1, z: 3 }],
      [[-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], { x: -1, y: 0, z: 0 }, { x: 0, y: 2, z: 3 }],
    ] as const) {
      const observed = bounds(matrix);
      near(observed.min, min);
      near(observed.max, max);
    }
  });
});

function frameNear(actual: IAutoMovieRigidTransform, expected: IAutoMovieRigidTransform): void {
  near(actual.position, expected.position);
  near(actual.rotation, expected.rotation);
  assert.ok(Math.abs(actual.rotation.w - expected.rotation.w) <= 1e-12);
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `Incorrect ${axis} component.`);
}
