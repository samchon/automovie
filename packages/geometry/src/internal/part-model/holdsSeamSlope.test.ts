import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftTangents } from "./ILoftTangents";
import { holdsSeamSlope } from "./holdsSeamSlope";

/** A straight ring along +X whose surface rises along +Y and leans by `lean` toward +Z. */
function side(lean: number, radius: number = 0): ILoftTangents {
  const along: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: lean };
  return { ring: [along, along, along], station: [up, up, up, up], radius };
}

const NEITHER: readonly [boolean, boolean] = [false, false];

test("equal sides hold a limit of rounding alone", (): void => {
  assert.ok(holdsSeamSlope(side(0.3), side(0.3), NEITHER, 1, 1e-12));
});

test("a lean between two sides holds exactly the limits that its angle does", (): void => {
  const angle: number = Math.atan(0.035);
  assert.ok(holdsSeamSlope(side(0), side(0.035), NEITHER, 1, angle + 1e-9));
  assert.ok(!holdsSeamSlope(side(0), side(0.035), NEITHER, 1, angle - 1e-9));
});

test("a limit of a right angle or more is judged by the cones of both normals", (): void => {
  const back: ILoftTangents = { ...side(0), station: side(0).station.map(() => ({ x: 0, y: -1, z: 0 })) };
  assert.ok(!holdsSeamSlope(side(0), back, NEITHER, 1, Math.PI / 2 + 0.1));
  assert.ok(holdsSeamSlope(side(0), side(1), NEITHER, 1, Math.PI / 2 + 0.1));
  assert.ok(holdsSeamSlope(side(0), back, NEITHER, 1, Math.PI));
});

test("a side that bends takes the flow of its peer, and two that bend take one flow", (): void => {
  for (const bends of [[true, false], [false, true], [true, true]] as const)
    assert.ok(holdsSeamSlope(side(0.4), side(-0.4), bends, 1, 1e-12), `${bends}`);
  assert.ok(!holdsSeamSlope(side(0.4), side(-0.4), NEITHER, 1, 0.1));
});

test("a station derivative that is only bounded widens the angle that is proven", (): void => {
  // The box of 0.1 about an upright derivative turns a normal by atan(0.1 / 0.9) at most.
  assert.ok(holdsSeamSlope(side(0), side(0, 0.1), NEITHER, 1, 0.2));
  assert.ok(!holdsSeamSlope(side(0), side(0, 0.1), NEITHER, 1, 0.05));
});

test("a side without a tangent plane proves nothing", (): void => {
  const flat: ILoftTangents = { ...side(0), station: side(0).station.map(() => ({ x: 1, y: 0, z: 0 })) };
  assert.ok(!holdsSeamSlope(flat, side(0), NEITHER, 1, 0.5));
});
