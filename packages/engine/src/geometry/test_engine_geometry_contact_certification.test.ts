import { AutoMovieEngineMotionBound } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResolveContactEventsAffinePath,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../test/src/support/numeric/vclose";

/**
 * Certifies sphere clearance only over the common path coverage.
 *
 * Scenarios:
 *
 * 1. Unequal spheres with a rotated local centre touch at the terminal
 *    boundary of their common coverage.
 * 2. A query beyond that coverage retains an unresolved suffix.
 * 3. Coincident centres certify overlap with an undefined support direction.
 */
export function test_engine_geometry_contact_certification(): void {
  const a: IAutoMoviePhysicalShapeSphere = {
    id: "a",
    kind: "sphere",
    material: "solid",
    radius: 0.25,
    transform: pose(0.5),
  };
  const b: IAutoMoviePhysicalShapeSphere = {
    ...a,
    id: "b",
    radius: 0.75,
    transform: pose(0),
  };
  const geometry = AutoMovieEngineMotionBound.timeOfImpact(a, b);
  assert.ok(geometry.success);

  // A begins at 1. Its half-turn carries the local offset to -0.5.
  // B is at 2.5, so A must gain exactly 1 m on B before they touch.
  const moving: IAutoMovieResolveContactEventsAffinePath = {
    type: "affine",
    interval: { start: 0, end: 1 },
    origin: { ...pose(1), rotation: { x: 0, y: 1, z: 0, w: 0 } },
    velocity: { x: 1, y: 0, z: 0 },
  };
  const fixed: IAutoMovieResolveContactEventsAffinePath = {
    type: "affine",
    interval: { start: 0.25, end: 2 },
    origin: pose(2.5),
    velocity: { x: 0, y: 0, z: 0 },
  };
  // A starts at 0.5 and reaches 1.5 at 1 s. A and B then lie 1 m apart.
  const paths = geometry.value.preparePaths(moving, fixed);
  assert.ok(paths.success);
  assert.equal(paths.value.sample(0), undefined);
  assert.equal(paths.value.first({ start: 0.25, end: 1 }).type, "clear");
  const closing = paths.value.terminal(1);
  assert.ok(closing.type === "hits");
  const hit = closing.hits[0]!;
  assert.equal(hit.contact, "terminal-touch");
  assert.equal(hit.time, 1);
  assert.ok(hit.witness);
  assert.ok(vclose(hit.witness.pointA, { x: 1.75, y: 0, z: 0 }, 1e-12));
  assert.ok(vclose(hit.witness.pointB, { x: 1.75, y: 0, z: 0 }, 1e-12));
  assert.ok(vclose(hit.witness.normal, { x: 1, y: 0, z: 0 }, 1e-12));

  const clearPrefix = geometry.value.preparePaths(
    { ...moving, velocity: { x: 0, y: 0, z: 0 } },
    fixed,
  );
  assert.ok(clearPrefix.success);
  const uncertain = clearPrefix.value.first({ start: 0.5, end: 1.5 });
  assert.ok(uncertain.type === "unresolved");
  assert.equal(uncertain.issues[0]?.reason, "coverage");
  assert.equal(uncertain.issues[0]?.window.start, 1);
  assert.equal(uncertain.issues[0]?.window.end, 1.5);
  assert.equal(clearPrefix.value.sample(1.5), undefined);

  const coincident = geometry.value.preparePaths(moving, {
    ...fixed,
    origin: pose(1),
  });
  assert.ok(coincident.success);
  const overlap = coincident.value.first({ start: 0.5, end: 1 });
  assert.ok(overlap.type === "hits");
  const touch = overlap.hits[0]!;
  assert.equal(touch.contact, "initial-overlap");
  assert.ok(nclose(touch.lower, -1, 1e-12) && nclose(touch.upper, -1, 1e-12));
  assert.equal(touch.witness, undefined);
}

function pose(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}
