import { AutoMovieGeometryMath } from "./AutoMovieGeometryMath";
import { AutoMovieGeometryMatrix4 } from "./AutoMovieGeometryMatrix4";
import { AutoMovieGeometryRigidTransform } from "./AutoMovieGeometryRigidTransform";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

describe("rigid frame placement", () => {
  const quarterTurn = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

  test("blends by ratio even when squaring the common weight would overflow or vanish", () => {
    const frames: IAutoMovieRigidTransform[] = [
      { position: { x: 1, y: 2, z: 0 }, rotation: quarterTurn },
      { position: { x: 3, y: 4, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: -1 } },
    ];
    const expected: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.blend(frames, [1, 1]);
    for (const w of [Number.MIN_VALUE, 1e-200, 1e200, Number.MAX_VALUE])
      assert.deepEqual(AutoMovieGeometryRigidTransform.blend(frames, [w, w]), expected);
  });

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
    frameNear(AutoMovieGeometryRigidTransform.prepareCompose(parent)(child), world);
    frameNear(AutoMovieGeometryRigidTransform.prepareRelative(parent)(world), child);
    frameNear(AutoMovieGeometryRigidTransform.prepareParent(child)(world), parent);
    const inverse = AutoMovieGeometryRigidTransform.inverse(world);
    near(AutoMovieGeometryRigidTransform.preparePoint(inverse)(world.position), { x: 0, y: 0, z: 0 });
    frameNear(AutoMovieGeometryRigidTransform.prepareCompose(world)(inverse), {
      position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    const bone = AutoMovieGeometryRigidTransform.bone({ worldPosition: world.position, worldRotation: world.rotation });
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
    const place = AutoMovieGeometryRigidTransform.preparePoint(frame);
    const first = place(local);
    near(first, world);
    near(AutoMovieGeometryRigidTransform.prepareLocalPoint(frame)(world), local);
    near(AutoMovieGeometryRigidTransform.prepareDirection(frame)(local), direction);
    near(AutoMovieGeometryRigidTransform.prepareLocalDirection(frame)(direction), local);
    first.x = 20;
    frame.position.x = 4;
    near(place(local), { x: 4, y: 2, z: 1 });
    assert.equal(first.x, 20);
    assert.deepEqual(local, { x: 2, y: 0, z: 0 });
    assert.deepEqual(AutoMovieGeometryMatrix4.transformDirection(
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
    frameNear(AutoMovieGeometryRigidTransform.blend([screw], [3]), screw);
    frameNear(AutoMovieGeometryRigidTransform.blend([screw, still, screw], [1, 0, 2]), screw);
    // Half of a screw is half its turn and half its slide.
    frameNear(AutoMovieGeometryRigidTransform.blend([still, screw], [0.5, 0.5]), {
      position: { x: 0, y: 2, z: 0 },
      rotation: { x: 0, y: Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) },
    });
    // A rotation and its negative are one turn.
    const other: IAutoMovieRigidTransform = {
      position: screw.position,
      rotation: { x: -0, y: -Math.SQRT1_2, z: -0, w: -Math.SQRT1_2 },
    };
    frameNear(AutoMovieGeometryRigidTransform.blend([still, other], [0.5, 0.5]), AutoMovieGeometryRigidTransform.blend([still, screw], [0.5, 0.5]));
    // Half a turn about a point keeps the point.
    const pivot = { x: 1, y: 2, z: 3 };
    const turned = AutoMovieGeometryRigidTransform.prepareDirection(screw)(pivot);
    const about: IAutoMovieRigidTransform = {
      position: { x: pivot.x - turned.x, y: pivot.y - turned.y, z: pivot.z - turned.z },
      rotation: quarterTurn,
    };
    for (const share of [0.1, 0.5, 0.8])
      near(AutoMovieGeometryRigidTransform.preparePoint(AutoMovieGeometryRigidTransform.blend([still, about], [1 - share, share]))(pivot), pivot);
  });

  test("bounds rotated, translated and mirrored boxes using their extrema", () => {
    const bounds = AutoMovieGeometryMath.prepareTransformedBoxBounds({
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
        const world: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(parent)(child);
        const tol: number = 1e-10 * s;
        const closeV = (a: IAutoMovieVector3, b: IAutoMovieVector3): void => {
          assert.ok(Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol && Math.abs(a.z - b.z) <= tol);
        };
        const rel: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(parent)(world);
        closeV(rel.position, child.position);
        const recParent: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareParent(child)(world);
        closeV(recParent.position, parent.position);
        const inv: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(world);
        closeV(AutoMovieGeometryRigidTransform.prepareCompose(world)(inv).position, { x: 0, y: 0, z: 0 });

        const pt: IAutoMovieVector3 = { x: 3 * s, y: -2 * s, z: 1 * s };
        const wpt: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(world)(pt);
        closeV(AutoMovieGeometryRigidTransform.prepareLocalPoint(world)(wpt), pt);
        const wdir: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(world)(pt);
        closeV(AutoMovieGeometryRigidTransform.prepareLocalDirection(world)(wdir), pt);

        const blended: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.blend([parent, parent], [1, 3]);
        closeV(blended.position, parent.position);

        const boneFrame: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.bone({
          worldPosition: parent.position,
          worldRotation: parent.rotation,
        });
        assert.equal(boneFrame.position, parent.position);
        assert.equal(boneFrame.rotation, parent.rotation);

        const pivot: IAutoMovieVector3 = { x: 0.5 * s, y: -0.25 * s, z: 0.75 * s };
        const pivoted: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.composeRootPivot(child, parent, pivot);
        // Applying pivoted about pivot must match child about pivot followed by parent.
        const relToPivot: IAutoMovieVector3 = { x: pt.x - pivot.x, y: pt.y - pivot.y, z: pt.z - pivot.z };
        const step1: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(child)(relToPivot);
        const atChild: IAutoMovieVector3 = {
          x: step1.x + pivot.x + child.position.x,
          y: step1.y + pivot.y + child.position.y,
          z: step1.z + pivot.z + child.position.z,
        };
        const viaChain: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(parent)(atChild);
        const stepComp: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(pivoted)(relToPivot);
        const viaPivot: IAutoMovieVector3 = {
          x: stepComp.x + pivot.x + pivoted.position.x,
          y: stepComp.y + pivot.y + pivoted.position.y,
          z: stepComp.z + pivot.z + pivoted.position.z,
        };
        closeV(viaPivot, viaChain);
      }
    }
  });

  test("covers turnPlaced extreme recovery, prepared inverse reuse, and edit-undo parity", () => {
    // Direct turnPlaced: forward (+1), inverse (-1), non-zero offset, extreme 1e308 recovery, and aliased output.
    const packed = new Float64Array([
      99, 88, 77,
      10, 20, 30, 0, 0, Math.SQRT1_2, Math.SQRT1_2,
    ]);
    const out = new Float64Array(3);
    AutoMovieGeometryRigidTransform.turnPlaced(packed, 3, 1, 1, 2, 3, out);
    near({ x: out[0]!, y: out[1]!, z: out[2]! }, { x: -2, y: 1, z: 3 });
    AutoMovieGeometryRigidTransform.turnPlaced(packed, 3, -1, out[0]!, out[1]!, out[2]!, out);
    near({ x: out[0]!, y: out[1]!, z: out[2]! }, { x: 1, y: 2, z: 3 });

    const halfZ = new Float64Array([0, 0, 0, 0, 0, 1, 0]);
    AutoMovieGeometryRigidTransform.turnPlaced(halfZ, 0, 1, 1e308, 0, Number.MIN_VALUE, out);
    assert.equal(out[0], -1e308);
    assert.equal(out[1], 0);
    assert.equal(out[2], Number.MIN_VALUE);
    // Aliased output buffer at offset 0 overwrites only translation slots after reading quaternion at 3..6.
    AutoMovieGeometryRigidTransform.turnPlaced(halfZ, 0, 1, 3, -4, 5, halfZ);
    assert.equal(halfZ[0], -3);
    assert.equal(halfZ[1], 4);
    assert.equal(halfZ[2], 5);

    // Prepared inverse-based readers read frame.rotation once at preparation and 0 times across 16 probes.
    let rotReads = 0;
    const watchedFrame: IAutoMovieRigidTransform = {
      position: { x: 1, y: 2, z: 3 },
      get rotation() {
        ++rotReads;
        return quarterTurn;
      },
    };
    const rel = AutoMovieGeometryRigidTransform.prepareRelative(watchedFrame);
    assert.equal(rotReads, 1);
    for (let i = 0; i < 16; ++i)
      rel({ position: { x: i, y: 2, z: 3 }, rotation: quarterTurn });
    assert.equal(rotReads, 1);

    rotReads = 0;
    const localPt = AutoMovieGeometryRigidTransform.prepareLocalPoint(watchedFrame);
    assert.equal(rotReads, 1);
    for (let i = 0; i < 16; ++i) localPt({ x: i, y: 2, z: 3 });
    assert.equal(rotReads, 1);

    rotReads = 0;
    const localDir = AutoMovieGeometryRigidTransform.prepareLocalDirection(watchedFrame);
    assert.equal(rotReads, 1);
    for (let i = 0; i < 16; ++i) localDir({ x: i, y: 0, z: 1 });
    assert.equal(rotReads, 1);

    rotReads = 0;
    const parentOf = AutoMovieGeometryRigidTransform.prepareParent(watchedFrame);
    assert.equal(rotReads, 1);
    for (let i = 0; i < 16; ++i)
      parentOf({ position: { x: i, y: 2, z: 3 }, rotation: quarterTurn });
    assert.equal(rotReads, 1);

    // Live-reading preparers and stateless operations satisfy edit-and-undo parity with fresh preparation.
    const live: IAutoMovieRigidTransform = {
      position: { x: 2, y: -1, z: 4 },
      rotation: { ...quarterTurn },
    };
    const compose = AutoMovieGeometryRigidTransform.prepareCompose(live);
    const point = AutoMovieGeometryRigidTransform.preparePoint(live);
    const dir = AutoMovieGeometryRigidTransform.prepareDirection(live);
    const probeChild: IAutoMovieRigidTransform = {
      position: { x: 3, y: 1, z: -2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const composed0 = compose(probeChild);
    const point0 = point(probeChild.position);
    const dir0 = dir(probeChild.position);
    const inv0 = AutoMovieGeometryRigidTransform.inverse(live);
    const pivot0 = AutoMovieGeometryRigidTransform.composeRootPivot(probeChild, live, { x: 1, y: 0, z: -1 });
    live.position.x = 50;
    assert.notDeepEqual(compose(probeChild), composed0);
    assert.notDeepEqual(point(probeChild.position), point0);
    live.position.x = 2;
    assert.deepEqual(compose(probeChild), composed0);
    assert.deepEqual(point(probeChild.position), point0);
    assert.deepEqual(dir(probeChild.position), dir0);
    assert.deepEqual(AutoMovieGeometryRigidTransform.inverse(live), inv0);
    assert.deepEqual(AutoMovieGeometryRigidTransform.composeRootPivot(probeChild, live, { x: 1, y: 0, z: -1 }), pivot0);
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
