import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { liftLandingSpace } from "./liftLandingSpace";

/** A sill 3.5 m up at (10, 3.5, 5), its landing facing world +X. */
const SILL: IAutoMovieTransform = {
  translation: { x: 10, y: 3.5, z: 5 },
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  scale: { x: 1, y: 1, z: 1 },
};
const [WIDTH, HEIGHT, GAP, DEPTH] = [1.2, 2.1, 0.03, 1.5];
const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint({ position: SILL.translation, rotation: SILL.rotation });
const local = (x: number, y: number, z: number): IAutoMovieVector3 => place({ x, y, z });
const LANDING = liftLandingSpace("deck", "atrium", "atrium/shaft", SILL, WIDTH, HEIGHT, GAP, DEPTH);

/** The most a point stands outside the cell's planes; nonpositive inside. */
function outside(point: IAutoMovieVector3): number {
  const [cell] = LANDING.space.cells;
  assert.ok(cell);
  return Math.max(...cell.planes.map(({ normal, offset }) => normal.x * point.x + normal.y * point.y + normal.z * point.z - offset));
}

test("bounds the landing by six planes from the sill across its width, height and reach", (): void => {
  assert.equal(LANDING.space.cells[0]?.planes.length, 6);
  assert.ok(outside(local(0, HEIGHT / 2, (GAP + DEPTH) / 2)) < 0);
  for (const corner of [local(-WIDTH / 2, 0, 0), local(WIDTH / 2, HEIGHT, GAP + DEPTH)]) assert.ok(Math.abs(outside(corner)) <= 1e-12, JSON.stringify(corner));
  for (const beyond of [local(WIDTH / 2 + 0.01, 1, 1), local(0, -0.01, 1), local(0, 1, -0.01), local(0, 1, GAP + DEPTH + 0.01)])
    assert.ok(outside(beyond) > 0, JSON.stringify(beyond));
});

test("lays the floor from the gap to the reach on the sill's level, anchored at the gap", (): void => {
  const { surface, space } = LANDING.support;
  assert.equal(space, "deck");
  assert.equal(surface.id, "atrium/deck/floor");
  for (const corner of surface.polygon) {
    assert.ok(Math.abs(corner.y - 3.5) <= 1e-12);
    assert.ok(Math.abs(outside(corner)) <= 1e-12, JSON.stringify(corner));
  }
  assert.deepEqual(surface.anchor, local(0, 0, GAP));
  assert.equal(LANDING.space.parent, "atrium/shaft");
});
