import type { IAutoMovieWorldSurface } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareSurfaceGround } from "./prepareSurfaceGround";
import { prepareSurfaceGroundSample } from "./prepareSurfaceGroundSample";

/** A two-by-two metre field whose corners rise by two metres per metre of X and one of Z. */
const field: IAutoMovieWorldSurface = {
  id: "terrace", walkable: true,
  polygon: [{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 2 }, { x: 0, z: 2 }],
  height: { kind: "heightfield", originX: 0, originZ: 0, spacingX: 2, spacingZ: 2, columns: 2, rows: 2, samples: [3, 7, 5, 9] },
};

void test("uses the same cell for height and normal and clamps beyond an edge", () => {
  const height = prepareSurfaceGround(field);
  const sample = prepareSurfaceGroundSample(field);
  assert.equal(height(0.5, 1.5), 5.5);
  assert.equal(sample(0.5, 1.5).height, 5.5);
  const normal = sample(0.5, 1.5).normal;
  assert.ok(normal);
  assert.ok(Math.abs(normal.x + 2 / Math.sqrt(6)) < 1e-12);
  assert.ok(Math.abs(normal.y - 1 / Math.sqrt(6)) < 1e-12);
  assert.ok(Math.abs(normal.z + 1 / Math.sqrt(6)) < 1e-12);
  const clamped = sample(-2, 1);
  assert.equal(clamped.height, 4);
  assert.equal(clamped.normal?.x, 0);
});
