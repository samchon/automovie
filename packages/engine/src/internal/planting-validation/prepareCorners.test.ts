import type {
  IAutoMoviePlantingPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCorners } from "./prepareCorners";

function placement(
  translation: IAutoMovieVector3,
  rotation: IAutoMoviePlantingPlacement["rotation"],
  scale: IAutoMovieVector3,
): IAutoMoviePlantingPlacement {
  return { id: "bed#0", slot: 0, translation, rotation, scale };
}

const identity = { x: 0, y: 0, z: 0, w: 1 };

test("returns no corners without a canopy", () => {
  assert.deepEqual(
    prepareCorners(null)(placement({ x: 1, y: 2, z: 3 }, identity, { x: 1, y: 1, z: 1 })),
    [],
  );
});

test("scales then translates the eight corners in x, y, z nesting order", () => {
  const corners: IAutoMovieVector3[] = prepareCorners({
    min: { x: -1, y: 0, z: -1 },
    max: { x: 1, y: 2, z: 1 },
  })(placement({ x: 10, y: 0, z: -5 }, identity, { x: 2, y: 1, z: 3 }));
  assert.deepEqual(corners, [
    { x: 8, y: 0, z: -8 },
    { x: 8, y: 0, z: -2 },
    { x: 8, y: 2, z: -8 },
    { x: 8, y: 2, z: -2 },
    { x: 12, y: 0, z: -8 },
    { x: 12, y: 0, z: -2 },
    { x: 12, y: 2, z: -8 },
    { x: 12, y: 2, z: -2 },
  ]);
});

test("rotates every corner by the member's quaternion", () => {
  // A quarter turn about +y carries +x to -z.
  const quarter = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const corners: IAutoMovieVector3[] = prepareCorners({
    min: { x: 1, y: 0, z: 0 },
    max: { x: 1, y: 0, z: 0 },
  })(placement({ x: 0, y: 0, z: 0 }, quarter, { x: 1, y: 1, z: 1 }));
  assert.equal(corners.length, 8);
  for (const corner of corners) {
    assert.ok(nclose(corner.x, 0, 1e-15), `x = ${corner.x}`);
    assert.equal(corner.y, 0);
    assert.ok(nclose(corner.z, -1, 1e-15), `z = ${corner.z}`);
  }
});

test("reuses the prepared corners for every placement", () => {
  const read = prepareCorners({ min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } });
  assert.deepEqual(
    read(placement({ x: 0, y: 0, z: 0 }, identity, { x: 1, y: 1, z: 1 }))[7],
    { x: 1, y: 1, z: 1 },
  );
  assert.deepEqual(
    read(placement({ x: 5, y: 0, z: 0 }, identity, { x: 1, y: 1, z: 1 }))[7],
    { x: 6, y: 1, z: 1 },
  );
});
