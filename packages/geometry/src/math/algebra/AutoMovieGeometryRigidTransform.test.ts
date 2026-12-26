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

  test("preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes", () => {
    const turns = [
      { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    ] as const;
    for (const s of [1e-3, 1, 1e3]) {
      for (const r of turns) {
        const parent: IAutoMovieRigidTransform = {
          position: { x: 2 * s, y: -3 * s, z: 4 * s },
          rotation: r,
        };
        const child: IAutoMovieRigidTransform = {
          position: { x: -1 * s, y: 5 * s, z: -2 * s },
          rotation: quarterTurn,
        };
        const world: IAutoMovieRigidTransform = Frame.prepareCompose(parent)(child);
        const tol: number = 1e-10 * s;
        const closeV = (a: IAutoMovieVector3, b: IAutoMovieVector3): void => {
          assert.ok(Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol && Math.abs(a.z - b.z) <= tol);
        };
        const rel: IAutoMovieRigidTransform = Frame.prepareRelative(parent)(world);
        closeV(rel.position, child.position);
        const recParent: IAutoMovieRigidTransform = Frame.prepareParent(child)(world);
        closeV(recParent.position, parent.position);
        const inv: IAutoMovieRigidTransform = Frame.inverse(world);
        closeV(Frame.prepareCompose(world)(inv).position, { x: 0, y: 0, z: 0 });

        const pt: IAutoMovieVector3 = { x: 3 * s, y: -2 * s, z: 1 * s };
        const wpt: IAutoMovieVector3 = Frame.preparePoint(world)(pt);
        closeV(Frame.prepareLocalPoint(world)(wpt), pt);
        const wdir: IAutoMovieVector3 = Frame.prepareDirection(world)(pt);
        closeV(Frame.prepareLocalDirection(world)(wdir), pt);

        const blended: IAutoMovieRigidTransform = Frame.blend([parent, parent], [1, 3]);
        closeV(blended.position, parent.position);

        const boneFrame: IAutoMovieRigidTransform = Frame.bone({
          worldPosition: parent.position,
          worldRotation: parent.rotation,
        });
        assert.equal(boneFrame.position, parent.position);
        assert.equal(boneFrame.rotation, parent.rotation);

        const pivot: IAutoMovieVector3 = { x: 0.5 * s, y: -0.25 * s, z: 0.75 * s };
        const pivoted: IAutoMovieRigidTransform = Frame.composeRootPivot(child, parent, pivot);
        // Applying pivoted about pivot must match child about pivot followed by parent.
        const relToPivot: IAutoMovieVector3 = { x: pt.x - pivot.x, y: pt.y - pivot.y, z: pt.z - pivot.z };
        const step1: IAutoMovieVector3 = Frame.prepareDirection(child)(relToPivot);
        const atChild: IAutoMovieVector3 = {
          x: step1.x + pivot.x + child.position.x,
          y: step1.y + pivot.y + child.position.y,
          z: step1.z + pivot.z + child.position.z,
        };
        const viaChain: IAutoMovieVector3 = Frame.preparePoint(parent)(atChild);
        const stepComp: IAutoMovieVector3 = Frame.prepareDirection(pivoted)(relToPivot);
        const viaPivot: IAutoMovieVector3 = {
          x: stepComp.x + pivot.x + pivoted.position.x,
          y: stepComp.y + pivot.y + pivoted.position.y,
          z: stepComp.z + pivot.z + pivoted.position.z,
        };
        closeV(viaPivot, viaChain);
      }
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
