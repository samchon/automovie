import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalShapeDistanceRead } from "./preparePhysicalShapeDistanceRead";
import { preparePhysicalShapeNearestQuery } from "./preparePhysicalShapeNearestQuery";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A quarter turn about +Z: local +X faces world +Y and local +Y faces world -X. */
const QUARTER_Z: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: Math.SQRT1_2,
  w: Math.SQRT1_2,
};

const LOCAL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: IDENTITY,
};

function v(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

/** Read a segment through both callers and require they agree on the distance. */
function read(
  shape: IAutoMoviePhysicalShape,
  pose: IAutoMovieRigidTransform,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
) {
  const nearest = preparePhysicalShapeNearestQuery(shape)(pose)(a, b);
  const distance: number = preparePhysicalShapeDistanceRead(shape)(pose)(a, b);
  assert.ok(
    nclose(distance, nearest.distance, 1e-12),
    `distance-only ${distance} and contact ${nearest.distance} share one search`,
  );
  return nearest;
}

describe("prepareShapeLocalQuery through its callers", () => {
  test("projects capsule points when the axis square is out of range", () => {
    const failures: string[] = [];
    for (const size of [1e-200, 1, 1e200]) {
      const shape: IAutoMoviePhysicalShape = {
        id: "capsule",
        kind: "capsule",
        material: "solid",
        radius: size / 2,
        halfLength: size,
        transform: LOCAL,
      };
      const distance = preparePhysicalShapeDistanceRead(shape)(LOCAL);
      for (const taper of [undefined, [0, 0]] as const) {
        const nearest = preparePhysicalShapeNearestQuery(shape, taper)(LOCAL);
        for (const x of [0, size]) {
          const point = v(x, 0, 0);
          const gap = x - size / 2;
          for (const end of [point, { ...point }]) {
            const label = [size, x, taper, point === end].join("/");
            const scalar = distance(point, end, taper);
            const full = nearest(point, end);
            if (scalar !== gap) failures.push(label + "/scalar/" + scalar);
            if (full.distance !== gap) failures.push(label + "/full/" + full.distance);
          }
        }
      }
    }
    assert.deepEqual(failures, []);
  });

  test("retains a radial contact for tiny and translated spheres", () => {
    const failures: string[] = [];
    for (const [x, radius] of [[0, 0.5], [0, 1e-310], [1099511627776, 0.5]] as const) {
      const shape: IAutoMoviePhysicalShape = {
        id: "sphere",
        kind: "sphere",
        material: "solid",
        radius,
        transform: LOCAL,
      };
      const pose = { ...LOCAL, position: v(x, 0, 0) };
      const point = v(x, 2 * radius, 0);
      for (const taper of [undefined, [0, 0]] as const) {
        const hit = preparePhysicalShapeNearestQuery(shape, taper)(pose)(point, point);
        if (hit.distance !== radius || hit.normal.x !== 0 ||
          hit.normal.y !== 1 || hit.normal.z !== 0 ||
          hit.point.x !== x || hit.point.y !== radius || hit.point.z !== 0)
          failures.push([x, radius, taper, hit.distance, hit.normal.y, hit.point.y].join("/"));
      }
    }
    assert.deepEqual(failures, []);
  });

  test("measures a box turned a quarter about +Z at its world faces", () => {
    // Half extents (1, 2, 3) turned onto world x in [8, 12], y in [-1, 1], z in [-3, 3].
    const box: IAutoMoviePhysicalShape = {
      id: "box",
      kind: "box",
      material: "solid",
      halfExtents: v(1, 2, 3),
      transform: LOCAL,
    };
    const pose: IAutoMovieRigidTransform = { position: v(10, 0, 0), rotation: QUARTER_Z };
    const above = read(box, pose, v(10, 5, 0), v(10, 5, 0));
    assert.ok(nclose(above.distance, 4, 1e-12));
    assert.ok(vclose(above.point, v(10, 1, 0), 1e-12));
    assert.ok(vclose(above.normal, v(0, 1, 0), 1e-12));
    const inside = read(box, pose, v(10, 0.5, 0), v(10, 0.5, 0));
    assert.ok(nclose(inside.distance, -0.5, 1e-12), "inside, the nearest face's depth");
    // A segment parallel to world y, 2 m beyond the x = 12 face across its span.
    const beside = read(box, pose, v(14, -5, 0), v(14, 5, 0));
    assert.ok(nclose(beside.distance, 2, 1e-12));
    assert.ok(nclose(beside.point.x, 12, 1e-12));
    assert.ok(vclose(beside.normal, v(1, 0, 0), 1e-12));
    assert.ok(nclose(beside.at.x, 14, 1e-12) && Math.abs(beside.at.y) <= 1 + 1e-12);
  });

  test("measures a capsule along its turned axis and widens a tapered segment", () => {
    // Axis local +Y of half length 1 turns onto world x in [-1, 1].
    const capsule: IAutoMoviePhysicalShape = {
      id: "capsule",
      kind: "capsule",
      material: "solid",
      radius: 0.5,
      halfLength: 1,
      transform: LOCAL,
    };
    const pose: IAutoMovieRigidTransform = { position: v(0, 0, 0), rotation: QUARTER_Z };
    const cap = read(capsule, pose, v(3, 0, 0), v(3, 0, 0));
    assert.ok(nclose(cap.distance, 1.5, 1e-12), "past the round end");
    const side = read(capsule, pose, v(0, 2, 0), v(0, 2, 0));
    assert.ok(nclose(side.distance, 1.5, 1e-12));
    assert.ok(vclose(side.point, v(0, 0.5, 0), 1e-12));
    assert.ok(vclose(side.normal, v(0, 1, 0), 1e-12));
    const parallel = read(capsule, pose, v(-5, 3, 0), v(5, 3, 0));
    assert.ok(nclose(parallel.distance, 2.5, 1e-12));
    const tapered = preparePhysicalShapeNearestQuery(capsule, [0.25, 0.25])(pose)(v(0, 2, 0), v(0, 2, 0));
    assert.ok(nclose(tapered.distance, 1.25, 1e-12), "a taper of 0.25 m closes the gap by its radius");
  });

  test("measures a hull of the unit cube at faces, across it and inside it", () => {
    const corners: IAutoMovieVector3[] = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push(v(x, y, z));
    const hull: IAutoMoviePhysicalShape = {
      id: "hull",
      kind: "hull",
      material: "solid",
      points: corners,
      transform: LOCAL,
    };
    const pose: IAutoMovieRigidTransform = LOCAL;
    const over = read(hull, pose, v(0, 0, 3), v(0, 0, 3));
    assert.ok(nclose(over.distance, 2, 1e-12));
    assert.ok(vclose(over.point, v(0, 0, 1), 1e-12));
    assert.ok(vclose(over.normal, v(0, 0, 1), 1e-12));
    const across = read(hull, pose, v(-5, 0, 4), v(5, 0, 4));
    assert.ok(nclose(across.distance, 3, 1e-12), "a segment over the top face");
    const deep = read(hull, pose, v(0, 0, 0.5), v(0, 0, 0.5));
    assert.ok(nclose(deep.distance, -0.5, 1e-12), "inside, the nearest face's depth");
  });
});
