import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanForceExchangeEdge } from "./prepareHumanForceExchangeEdge";

/** A 0.4 m by 0.2 m base about the origin, its corners in no particular order. */
const BASE: readonly IAutoMovieVector3[] = [
  { x: 0.2, y: 0, z: 0.1 },
  { x: -0.2, y: 0, z: -0.1 },
  { x: -0.2, y: 0, z: 0.1 },
  { x: 0.2, y: 0, z: -0.1 },
];

const ROUNDING: number = 1e-12;

test("measures a centre's floor distance to the base's edge along a direction", () => {
  // The centre's height does not matter: only its floor point is measured.
  const edge = prepareHumanForceExchangeEdge({ x: 0, y: 1, z: 0 }, BASE);
  assert.ok(Math.abs(edge({ x: 1, y: 0, z: 0 }) - 0.2) <= ROUNDING);
  assert.ok(Math.abs(edge({ x: 0, y: 0, z: -1 }) - 0.1) <= ROUNDING);
  // At 45 degrees the long side is out of reach: the short side at 0.1 m
  // is met after 0.1 √2 m.
  assert.ok(Math.abs(edge({ x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }) - 0.1 * Math.SQRT2) <= ROUNDING);
});

test("measures from an off-centre point to the far and near sides", () => {
  const edge = prepareHumanForceExchangeEdge({ x: 0.1, y: 0, z: 0 }, BASE);
  assert.ok(Math.abs(edge({ x: 1, y: 0, z: 0 }) - 0.1) <= ROUNDING);
  assert.ok(Math.abs(edge({ x: -1, y: 0, z: 0 }) - 0.3) <= ROUNDING);
});

test("gives no extent for a centre outside the base or a base without area", () => {
  assert.equal(prepareHumanForceExchangeEdge({ x: 0.3, y: 0, z: 0 }, BASE)({ x: -1, y: 0, z: 0 }), 0);
  assert.equal(prepareHumanForceExchangeEdge({ x: 0, y: 0, z: 0 }, BASE.slice(0, 2))({ x: 1, y: 0, z: 0 }), 0);
});
