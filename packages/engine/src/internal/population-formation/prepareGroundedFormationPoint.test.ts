import type { IAutoMovieFormationPlacement, IAutoMovieWorldSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

const FORMATION: IAutoMovieFormationPlacement = {
  id: "unit",
  count: 2,
  layout: { kind: "line", files: 2, ranks: 1, spacing: { lateral: 2, depth: 1 } },
  seed: 1,
  anchor: { x: 2, y: 7, z: 0 },
  facingDeg: 0,
};

describe("prepareGroundedFormationPoint", () => {
  test("lifts a local point by the ground's rise from the anchor", () => {
    // World (6, 3) stands 4 m up-slope of the anchor: 2 m of rise.
    const place = prepareGroundedFormationPoint({ ...FORMATION, ground: [RAMP] });
    assert.deepEqual(place({ x: 4, z: 3 }), { x: 6, y: 9, z: 3 });
    assert.deepEqual(place({ x: -4, z: 0 }), { x: -2, y: 5, z: 0 });
  });

  test("keeps the anchor height off the ground, under an unsupported anchor and without ground", () => {
    const grounded = prepareGroundedFormationPoint({ ...FORMATION, ground: [RAMP] });
    assert.deepEqual(grounded({ x: 18, z: 0 }), { x: 20, y: 7, z: 0 });
    const offAnchor = prepareGroundedFormationPoint({ ...FORMATION, anchor: { x: 30, y: 7, z: 0 }, ground: [RAMP] });
    assert.deepEqual(offAnchor({ x: -26, z: 0 }), { x: 4, y: 7, z: 0 });
    assert.deepEqual(prepareGroundedFormationPoint(FORMATION)({ x: 4, z: 3 }), { x: 6, y: 7, z: 3 });
    assert.deepEqual(prepareGroundedFormationPoint({ ...FORMATION, ground: [] })({ x: 4, z: 3 }), { x: 6, y: 7, z: 3 });
  });
});
