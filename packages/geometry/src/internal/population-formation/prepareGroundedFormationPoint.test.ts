import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePopulationPlacement, IAutoMovieWorldSurface } from "@automovie/interface";

import { prepareGroundedFormationPoint } from "./prepareGroundedFormationPoint";

// A 20 m square rising half a metre per metre along +X.
const RAMP: IAutoMovieWorldSurface = {
  id: "ramp",
  polygon: [
    { x: -10, z: -10 },
    { x: 10, z: -10 },
    { x: 10, z: 10 },
    { x: -10, z: 10 },
  ],
  height: { kind: "plane", originHeight: 1, slopeX: 0.5, slopeZ: 0 },
  walkable: true,
};

const FORMATION: IAutoMoviePopulationPlacement = {
  id: "unit",
  count: 2,
  layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 2, z: 1 } },
  seed: 1,
  anchor: { x: 2, y: 7, z: 0 },
  facingDeg: 0,
};

describe("prepareGroundedFormationPoint", () => {
  test("lifts a local point by the ground's rise from the anchor", () => {
    // World (6, 3) stands 4 m up-slope of the anchor: 2 m of rise.
    const place = prepareGroundedFormationPoint({ ...FORMATION, ground: [RAMP] });
    assert.deepEqual(place({ x: 4, y: 0, z: 3 }), { x: 6, y: 9, z: 3 });
    assert.deepEqual(place({ x: -4, y: 0, z: 0 }), { x: -2, y: 5, z: 0 });
  });

  test("keeps the anchor height off the ground, under an unsupported anchor and without ground", () => {
    const grounded = prepareGroundedFormationPoint({ ...FORMATION, ground: [RAMP] });
    assert.deepEqual(grounded({ x: 18, y: 0, z: 0 }), { x: 20, y: 7, z: 0 });
    const offAnchor = prepareGroundedFormationPoint({ ...FORMATION, anchor: { x: 30, y: 7, z: 0 }, ground: [RAMP] });
    assert.deepEqual(offAnchor({ x: -26, y: 0, z: 0 }), { x: 4, y: 7, z: 0 });
    assert.deepEqual(prepareGroundedFormationPoint(FORMATION)({ x: 4, y: 0, z: 3 }), { x: 6, y: 7, z: 3 });
    assert.deepEqual(prepareGroundedFormationPoint({ ...FORMATION, ground: [] })({ x: 4, y: 0, z: 3 }), { x: 6, y: 7, z: 3 });
  });
});
