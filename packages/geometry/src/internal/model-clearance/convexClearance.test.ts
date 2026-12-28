import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import type { IClearanceSolid } from "./IClearanceSolid";
import { convexClearance } from "./convexClearance";

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;

function sphereSolid(center: IAutoMovieVector3, radius: number): IClearanceSolid {
  const shape: IAutoMoviePhysicalShape = {
    id: "ball",
    material: "skin",
    kind: "sphere",
    radius,
    transform: { position: center, rotation: STILL },
  };
  return {
    core: prepareSeparationCore(shape),
    min: { x: center.x - radius, y: center.y - radius, z: center.z - radius },
    max: { x: center.x + radius, y: center.y + radius, z: center.z + radius },
  };
}

function flatArchHull(gapAboveBox: number): IClearanceSolid {
  // Convex hull whose lower surface approximates y = gapAboveBox + 0.06 * x^16 on [-1, 1],
  // sampled densely near x in [0.15, 1] so Newton shrinks x by ~15/16 per step and hits
  // BISECT_AFTER while still separated on the approach side (x > 0).
  const pts: IAutoMovieVector3[] = [];
  const topY: number = 0.2;
  const xs: number[] = [0];
  let r: number = 1;
  for (let k: number = 0; k <= 40; ++k) {
    xs.push(-r, r);
    r *= 0.94;
  }
  for (const x of xs) {
    const x2: number = x * x;
    const x4: number = x2 * x2;
    const x8: number = x4 * x4;
    const y: number = gapAboveBox + 0.06 * x8 * x8;
    pts.push({ x, y, z: -0.5 }, { x, y, z: 0.5 });
  }
  pts.push(
    { x: -1, y: topY, z: -0.5 },
    { x: -1, y: topY, z: 0.5 },
    { x: 1, y: topY, z: -0.5 },
    { x: 1, y: topY, z: 0.5 },
  );
  const shape: IAutoMoviePhysicalShape = {
    id: "arch",
    material: "skin",
    kind: "hull",
    points: pts,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
  };
  return {
    core: prepareSeparationCore(shape),
    min: { x: -1, y: gapAboveBox, z: -0.5 },
    max: { x: 1, y: topY, z: 0.5 },
  };
}

function flatBoxSolid(): IClearanceSolid {
  const shape: IAutoMoviePhysicalShape = {
    id: "box",
    material: "skin",
    kind: "box",
    halfExtents: { x: 1e-4, y: 0.1, z: 0.5 },
    transform: { position: { x: 0, y: -0.1, z: 0 }, rotation: STILL },
  };
  return {
    core: prepareSeparationCore(shape),
    min: { x: -1e-4, y: -0.2, z: -0.5 },
    max: { x: 1e-4, y: 0, z: 0.5 },
  };
}

describe("convexClearance", (): void => {
  test("returns null for a near-miss minimum that enters bisection without breaching gap, and exact travel for a true hit", (): void => {
    const fixedBox: IClearanceSolid = flatBoxSolid();
    // Moving arch sweeps along X above fixedBox (top at y = 0) with minimum clearance 2e-13 > limit (~1.42e-14).
    // High-order curvature takes >24 Newton steps before crossing x = 0; bisection probes a clear midpoint
    // on the far side (slope <= 0) and must NOT fabricate a collision.
    const nearMissArch: IClearanceSolid = flatArchHull(2e-13);
    const missResult: number | null = convexClearance(
      nearMissArch,
      fixedBox,
      { x: 1, y: 0, z: 0 },
      0,
      [-1, 1],
      1e-14,
    );
    assert.equal(missResult, null, `near-miss minimum should return null, got ${missResult}`);

    // Positive control: true grazing hit at y = 0.6 -> exact rightmost contact x = sqrt(1^2 - 0.6^2) = 0.8.
    const fixed: IClearanceSolid = sphereSolid({ x: 0, y: 0, z: 0 }, 0.5);
    const grazingHit: IClearanceSolid = sphereSolid({ x: 0, y: 0.6, z: 0 }, 0.5);
    const hitResult: number | null = convexClearance(
      grazingHit,
      fixed,
      { x: 1, y: 0, z: 0 },
      0,
      [-2, 2],
      1e-9,
    );
    assert.ok(hitResult !== null && Math.abs(hitResult - 0.8) <= 1e-7, `expected 0.8, got ${hitResult}`);
  });
});
