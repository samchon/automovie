import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftMesh } from "./ILoftMesh";
import { findMissedLoftPlaces } from "./findMissedLoftPlaces";
import { prepareLoftReach } from "./prepareLoftReach";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { prepareNearestSurfacePoint } from "../mesh-nearest/prepareNearestSurfacePoint";

const { cos, sin } = AutoMovieGeometryMath;

const RADIUS: number = 10;
const DETAIL: number = 0.5;
const TOLERANCE: number = 0.5;

/** An ellipsoid with these half axes about a place on the x axis. */
const body = (x: number, [wide, high, deep]: AutoMovieVector3Tuple): ILoftComposition.IPart => ({
  type: "part", name: "body", root: 0, frame: null,
  solid: prepareLoftSolid({
    detail: DETAIL, start: [x, -high, 0], end: [x, high, 0],
    rows: Array.from({ length: 11 }, (_, i) => {
      const level: number = Math.PI * (i + 1) / 12;
      return Array.from({ length: 24 }, (__, j): AutoMovieVector3Tuple => [
        x + wide * sin(level) * cos(Math.PI * j / 12), -high * cos(level), deep * sin(level) * sin(Math.PI * j / 12),
      ]);
    }),
  }),
});
const ball = (x: number): ILoftComposition.IPart => body(x, [RADIUS, RADIUS, RADIUS]);

/** Distance from the sphere of the ball about a place on the x axis. */
const off = (x: number, [a, b, c]: readonly [number, number, number]): number =>
  Math.sqrt((a - x) * (a - x) + b * b + c * c) - RADIUS;

/** The triangles of the parts as faces, but for those whose corners are all left out. */
const facesOf = (
  parts: readonly (readonly [ILoftComposition.IPart, (corner: AutoMovieVector3Tuple) => boolean])[],
): Pick<ILoftMesh, "indices" | "positions"> => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const [{ solid: { positions: p, triangles } }, leaves] of parts) {
    const first: number = positions.length / 3;
    for (const v of p) positions.push(v);
    for (let k: number = 0; k < triangles.length; k += 3) {
      const face: number[] = [...triangles.subarray(k, k + 3)];
      if (!face.every((id) => leaves([p[3 * id]!, p[3 * id + 1]!, p[3 * id + 2]!])))
        indices.push(...face.map((id) => first + id));
    }
  }
  return { positions: Float64Array.from(positions), indices: Uint32Array.from(indices) };
};

const NONE = { count: 0, at: null };

test("a cap without faces is found, and a whole ball has none", () => {
  const tree: ILoftComposition.IPart = ball(0);
  assert.deepEqual(findMissedLoftPlaces(tree, facesOf([[tree, () => false]]), false, TOLERANCE), NONE);
  const holed = facesOf([[tree, ([x]) => x > 8]]);
  const { count, at } = findMissedLoftPlaces(tree, holed, false, TOLERANCE);
  assert.ok(count > 0);
  assert.ok(at![0] > 8 && Math.abs(off(0, at!)) <= DETAIL, `${at}`);
  // The cap lies on the side that answers for both.
  assert.deepEqual(findMissedLoftPlaces(tree, holed, true, TOLERANCE), { count, at });
  // Nothing of the hole is farther from a face than the ball is wide.
  assert.deepEqual(findMissedLoftPlaces(tree, holed, false, 2 * RADIUS), NONE);
  // Without any face all of the ball is missed.
  assert.ok(findMissedLoftPlaces(tree, facesOf([]), false, TOLERANCE).count > count);
});

test("a part much thinner than its cells is found where the mesh has none of it", () => {
  const [left, plate] = [ball(0), body(30, [5, 5, 0.05])];
  const tree: ILoftComposition = { type: "union", radius: 0, children: [left, plate] };
  const { count, at } = findMissedLoftPlaces(tree, facesOf([[left, () => false]]), false, TOLERANCE);
  assert.ok(count > 0);
  assert.ok(Math.abs(at![0] - 30) <= 5 + DETAIL && Math.abs(at![2]) <= 0.05 + DETAIL, `${at}`);
  assert.deepEqual(findMissedLoftPlaces(
    tree, facesOf([[left, () => false], [plate, () => false]]), false, TOLERANCE,
  ), NONE);
});

test("walls that a union buries are not asked for, and the wall of a cut is", () => {
  const [one, other] = [ball(-6), ball(6)];
  const joined = facesOf([[one, (at) => off(6, at) < 0], [other, (at) => off(-6, at) < 0]]);
  assert.deepEqual(findMissedLoftPlaces(
    { type: "union", radius: 0, children: [one, other] }, joined, false, TOLERANCE,
  ), NONE);

  const [stock, tool] = [ball(0), ball(12)];
  const cut: ILoftComposition = { type: "difference", radius: 0, children: [stock, tool] };
  const rind = facesOf([[stock, (at) => off(12, at) < 0]]);
  const { count, at } = findMissedLoftPlaces(cut, rind, false, TOLERANCE);
  assert.ok(count > 0);
  assert.ok(Math.abs(off(12, at!)) <= DETAIL && off(0, at!) < DETAIL, `${at}`);
  const whole = facesOf([[stock, (place) => off(12, place) < 0], [tool, (place) => off(0, place) > 0]]);
  assert.deepEqual(findMissedLoftPlaces(cut, whole, false, TOLERANCE), NONE);
});

test("reuses a prepared reach and nearest index with the same answer as a fresh search", () => {
  const tree: ILoftComposition.IPart = ball(0);
  const mesh = facesOf([[tree, ([x]) => x > 8]]);
  const fresh = findMissedLoftPlaces(tree, mesh, false, TOLERANCE);
  const loftReach = prepareLoftReach(tree, TOLERANCE);
  let reaches = 0;
  const countedReach: ReturnType<typeof prepareLoftReach> = {
    ...loftReach,
    reach: (near, place, out) => {
      ++reaches;
      return loftReach.reach(near, place, out);
    },
  };
  const nearest = prepareNearestSurfacePoint(mesh.positions, mesh.indices);
  let nearCalls = 0;
  const countedNearest: ReturnType<typeof prepareNearestSurfacePoint> = (point, query) => {
    ++nearCalls;
    return nearest(point, query);
  };
  const shared = findMissedLoftPlaces(tree, mesh, false, TOLERANCE, {
    loftReach: countedReach,
    nearest: countedNearest,
  });
  assert.deepEqual(shared, fresh);
  assert.ok(fresh.count > 0);
  assert.ok(reaches > 0 && nearCalls > 0);
  // Control: a fresh search copies the mesh into its own nearest index, while the shared
  // search reads none of it, since its prepared index already holds the copy.
  let meshReads = 0;
  const watched = <T extends Float64Array | Uint32Array>(values: T): T =>
    new Proxy(values, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++meshReads;
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  const controlMesh = { positions: watched(mesh.positions), indices: watched(mesh.indices) };
  assert.deepEqual(findMissedLoftPlaces(tree, controlMesh, false, TOLERANCE), fresh);
  const controlReads = meshReads;
  meshReads = 0;
  const sharedOnWatched = findMissedLoftPlaces(tree, {
    positions: watched(mesh.positions),
    indices: watched(mesh.indices),
  }, false, TOLERANCE, { loftReach: countedReach, nearest: countedNearest });
  assert.deepEqual(sharedOnWatched, fresh);
  assert.ok(controlReads > 0, `fresh search reads the mesh ${controlReads} times`);
  assert.equal(meshReads, 0, `shared search reads the mesh ${meshReads} times`);
});
