import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftMesh } from "./ILoftMesh";
import { boundLoftFaces } from "./boundLoftFaces";
import { prepareLoftReach } from "./prepareLoftReach";
import { prepareLoftSolid } from "./prepareLoftSolid";

const { cos, sin } = AutoMovieGeometryMath;

const RADIUS: number = 10;
const DETAIL: number = 0.5;

/** A ball about a place on the plane of reflection or beside it. */
const ball = (x: number): ILoftComposition.IPart => ({
  type: "part", name: "ball", root: 0, frame: null,
  solid: prepareLoftSolid({
    detail: DETAIL, start: [x, -RADIUS, 0], end: [x, RADIUS, 0],
    rows: Array.from({ length: 11 }, (_, i) => {
      const level: number = Math.PI * (i + 1) / 12;
      return Array.from({ length: 24 }, (__, j): AutoMovieVector3Tuple => [
        x + RADIUS * sin(level) * cos(Math.PI * j / 12), -RADIUS * cos(level), RADIUS * sin(level) * sin(Math.PI * j / 12),
      ]);
    }),
  }),
});

test("a cap crossing needs a sign witness even when the face direction grazes the ball", () => {
  const tree = ball(0);
  const { reach } = prepareLoftReach(tree, 1);
  // The first scaled step for 0.875 would exceed one. The tangent can
  // never enter the ball, but the cap is within the final interval.
  const near = reach(tree, [0, RADIUS + 0.875, 0], [1, 0, 0]);
  assert.ok(near.within >= 0.875 && near.within < 1, JSON.stringify(near));
  assert.equal(reach(tree, [0, RADIUS + 1.25, 0], [1, 0, 0]).within, Infinity);
});

/** Eight faces between the places at which the axes leave the ball, all of them on it. */
const octahedron = (): Pick<ILoftMesh, "indices" | "positions" | "normals"> => {
  const normals: Float64Array = Float64Array.of(1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1);
  const indices: number[] = [];
  for (const x of [0, 1]) for (const y of [2, 3]) for (const z of [4, 5])
    indices.push(...((x + y + z) % 2 === 0 ? [x, y, z] : [x, z, y]));
  return { indices: Uint32Array.from(indices), positions: normals.map((v) => RADIUS * v), normals };
};

/** Way from the middle of a face of the octahedron to the ball. */
const SAG: number = RADIUS * (1 - 1 / Math.sqrt(3));

test("a face whose corners lie on the surface stays open while its middle is farther off than the tolerance", () => {
  const tree: ILoftComposition = ball(0);
  for (const symmetric of [false, true]) {
    const near = boundLoftFaces(tree, octahedron(), symmetric, 0.9 * SAG);
    assert.equal(near.within, 0.9 * SAG);
    assert.equal(near.open.count, 8);
    assert.ok(near.open.at!.some((v) => Math.abs(v) === RADIUS));
    // What is measured is the distance of the middle, up to the miss of a reading.
    assert.ok(Math.abs(near.farthest.distance - SAG) <= DETAIL, `${near.farthest.distance}`);
    for (const v of near.farthest.at!) assert.ok(Math.abs(Math.abs(v) - RADIUS / 3) < 1e-9);

    const wide = boundLoftFaces(tree, octahedron(), symmetric, 1.7 * SAG);
    assert.deepEqual(wide.open, { count: 0, at: null });
    assert.ok(wide.farthest.distance <= SAG + DETAIL);
  }
});

test("a face beside the surface is proved by where the material ends, and one that no surface lies near is open", () => {
  const tree: ILoftComposition = { type: "union", radius: 0, children: [ball(-6), ball(6)] };
  /** A small face that looks along x. */
  const face = (x: number): Pick<ILoftMesh, "indices" | "positions" | "normals"> => ({
    indices: Uint32Array.of(0, 1, 2),
    positions: Float64Array.of(x, -0.1, -0.1, x, 0.2, -0.1, x, -0.1, 0.2),
    normals: Float64Array.of(1, 0, 0, 1, 0, 0, 1, 0, 0),
  });
  // Both sides of the outer wall of the right ball, which passes x = 16.
  for (const x of [15, 17]) {
    assert.equal(boundLoftFaces(tree, face(x), false, 2.5).open.count, 0);
    assert.equal(boundLoftFaces(tree, face(x), false, 0.4).open.count, 1);
  }
  // The wall of each ball inside of the other one bounds no material.
  assert.equal(boundLoftFaces(tree, face(4), false, 2.5).open.count, 1);
  // Far outside even the side is read from the whole tree.
  const far = boundLoftFaces(tree, face(60), false, 2.5);
  assert.equal(far.open.count, 1);
  assert.ok(Math.abs(far.farthest.distance - 44) <= DETAIL);
});
