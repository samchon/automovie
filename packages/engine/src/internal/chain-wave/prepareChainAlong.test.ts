import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieEngineMotionPath } from "../../motion/AutoMovieEngineMotionPath";
import { prepareChainAlong } from "./prepareChainAlong";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function straightPath(length: number, closed: boolean): AutoMovieEngineMotionPath.IPrepared {
  return {
    length,
    closed,
    at: (distance: number): AutoMovieEngineMotionPath.ISample => ({
      distance,
      point: { x: 0, y: 0, z: distance },
      tangent: { x: 0, y: 0, z: -1 },
      rotation: IDENTITY,
      curvature: { x: 0, y: 0, z: 0 },
    }),
    nearest: (): AutoMovieEngineMotionPath.INearest => {
      throw new Error("unused");
    },
  };
}

describe("prepareChainAlong", (): void => {
  test("places contiguous and separated links along the path, wraps closed laps, and applies axial twist", (): void => {
    const offsets = [
      { from: 0, to: 2, sharesPrevious: false },
      { from: 2, to: 5, sharesPrevious: true },
    ];
    // Open straight path along +Z: chord front - trailing points along +Z while tangent is -Z,
    // or let's verify exact positions and axial roll composition.
    const openAlong = prepareChainAlong(
      {
        ...straightPath(10, false),
        at: (distance: number): AutoMovieEngineMotionPath.ISample => ({
          distance,
          point: { x: 0, y: 0, z: distance },
          tangent: { x: 0, y: 0, z: 1 },
          rotation: IDENTITY,
          curvature: { x: 0, y: 0, z: 0 },
        }),
      },
      (t: number): number => 5 + t,
      (distance: number): number => 90 * distance,
      offsets,
      5,
    );

    // At t = 1, leading = 6: link 0 spans [6, 4], link 1 reuses trailing=4 and spans [4, 1].
    const frames = openAlong(1);
    assert.equal(frames.length, 2);
    assert.deepEqual(frames[0]!.position, { x: 0, y: 0, z: 6 });
    assert.deepEqual(frames[1]!.position, { x: 0, y: 0, z: 4 });
    // At distance 4, roll angle = 90 * 4 = 360 deg -> half-angle 180 deg -> rotation (0, 0, 0, -1) (unit rotation).
    assert.ok(Math.abs(frames[1]!.rotation.z) <= 1e-12);
    assert.ok(Math.abs(Math.abs(frames[1]!.rotation.w) - 1) <= 1e-12);
    assert.ok(Math.abs(Math.hypot(frames[1]!.rotation.x, frames[1]!.rotation.y, frames[1]!.rotation.z, frames[1]!.rotation.w) - 1) <= 1e-12);

    // Closed path reduces huge lap counts before subtracting link offsets.
    const closedAlong = prepareChainAlong(
      {
        ...straightPath(10, true),
        at: (distance: number): AutoMovieEngineMotionPath.ISample => ({
          distance,
          point: { x: 0, y: 0, z: distance },
          tangent: { x: 0, y: 0, z: 1 },
          rotation: IDENTITY,
          curvature: { x: 0, y: 0, z: 0 },
        }),
      },
      (): number => 103,
      undefined,
      [{ from: 0, to: 2, sharesPrevious: false }],
      2,
    );
    assert.deepEqual(closedAlong(0)[0]!.position, { x: 0, y: 0, z: 3 });
  });

  test("refuses out-of-range open head distances and coincident link chord endpoints", (): void => {
    const openAlong = prepareChainAlong(
      straightPath(10, false),
      (t: number): number => t,
      undefined,
      [{ from: 0, to: 3, sharesPrevious: false }],
      3,
    );
    assert.throws((): unknown => openAlong(2), /head distance must be in \[3, 10\]/);
    assert.throws((): unknown => openAlong(11), /head distance must be in \[3, 10\]/);

    const degenerate = prepareChainAlong(
      straightPath(10, false),
      (): number => 5,
      undefined,
      [{ from: 1, to: 1, sharesPrevious: false }],
      2,
    );
    assert.throws((): unknown => degenerate(0), /Link 0 has coincident chord endpoints/);
  });
});
