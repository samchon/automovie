import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeHull,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { prepareShapePairContact } from "./prepareShapePairContact";

const ORIGIN: IAutoMovieRigidTransform = pose(point());

describe("prepareShapePairContact", () => {
  it("reads each hull once and retains independent contacts through edits and undo", () => {
    const target = box(point(1, 1, 1));
    for (const count of [8, 16]) {
      let captures = 0;
      let pointReads = 0;
      const block = hull(point(1, 1, 1));
      const source = {
        ...block,
        get points() {
          ++pointReads;
          return block.points;
        },
        get hull() {
          ++captures;
          return buildPhysicalHullFaces(block.points);
        },
      };
      const previous = prepareShapePairContact(source, target);
      const far = pose(point(5));
      const original = prepareShapePairContact(hull(point(1, 1, 1)), target)(ORIGIN, far);
      assert.deepEqual([captures, pointReads], [1, 1]);
      for (const width of [1, 2, 1]) {
        for (const p of block.points) p.x = Math.sign(p.x) * width;
        captures = 0;
        pointReads = 0;
        const current = prepareShapePairContact(source, target);
        assert.deepEqual([captures, pointReads], [1, 1]);
        const fresh = prepareShapePairContact(hull(point(width, 1, 1)), target);
        for (let i = 0; i < count; ++i) {
          const contact = current(ORIGIN, far);
          assert.deepEqual(contact, fresh(ORIGIN, far));
          assert.equal(contact.distance, 4 - width);
          const retained = previous(ORIGIN, far);
          assert.equal(retained.distance, 3);
          assert.deepEqual(retained, original);
        }
        assert.equal(captures, 1);
        assert.equal(pointReads, 1);
      }
    }
  });

  it("returns ordered witnesses on overlapping, touching and separated spheres", () => {
    // Radii 0.5 and 0.25 along +X: distance x - 0.75, witnesses on each surface.
    const read = prepareShapePairContact(sphere(0.5), sphere(0.25));
    for (const [x, distance] of [[0.125, -0.625], [0.75, 0], [1, 0.25]] as const) {
      const result = read(ORIGIN, pose(point(x)));
      assert.equal(result.distance, distance);
      vector(result.normal, point(1));
      vector(result.pointA, point(0.5));
      vector(result.pointB, point(x - 0.25));
    }
  });

  it("normalizes an off-axis centre offset for nested spheres", () => {
    // |(0.1875, 0.25)| = 0.3125; 0.3125 - 0.75 = -0.4375 along (0.6, 0.8).
    const result = prepareShapePairContact(sphere(0.5), sphere(0.25))(
      ORIGIN,
      pose(point(0.1875, 0.25)),
    );
    close(result.distance, -0.4375);
    vector(result.normal, point(0.6, 0.8));
    vector(result.pointA, point(0.3, 0.4));
    vector(result.pointB, point(0.0375, 0.05));
  });

  it("finds the nearest outward box face for an enclosed sphere", () => {
    // After the quarter turn the box spans y in [-1, 1]; the sphere at
    // y = 0.75 exits fastest through y = 1, at depth 1 - 0.75 + 0.25 = 0.5.
    const read = prepareShapePairContact(sphere(0.25), box(point(1, 2, 3)));
    const turnZ: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const contact = read(pose(point(0, 0.75)), { ...ORIGIN, rotation: turnZ });
    close(contact.distance, -0.5);
    vector(contact.normal, point(0, -1));
    vector(contact.pointA, point(0, 0.5));
    vector(contact.pointB, point(0, 1));
  });

  it("scales penetration and face witnesses with the shapes", () => {
    for (const size of [1, 2 ** -37]) {
      const read = prepareShapePairContact(
        box(point(3 * size, 2 * size, size)),
        box(point(2 * size, size, size)),
      );
      const result = read(ORIGIN, pose(point(size, size / 2, size / 4)));
      close(result.distance, -1.75 * size, size * 1e-12);
      vector(result.normal, point(0, 0, 1));
      close(result.pointA.z, size, size * 1e-12);
      close(result.pointB.z, -0.75 * size, size * 1e-12);
    }
  });

  it("selects the least-overlap axis and its surface witnesses after a common turn", () => {
    const shape = box(point(1, 1, 1));
    const read = prepareShapePairContact(shape, shape);
    const rotation = axisAngle(point(1, 2, 3), 35);
    const parent = { ...ORIGIN, rotation };
    for (const [offset, axis, depth] of [
      [point(1.25, 0.25, 0.5), point(1), 0.75],
      [point(0.25, 1.5, 0.5), point(0, 1), 0.5],
    ] as const) {
      const normal = rotate(rotation, axis);
      const result = read(parent, { ...parent, position: rotate(rotation, offset) });
      close(result.distance, -depth);
      vector(result.normal, normal);
      close(dot(result.pointA, normal), 1);
      vector(subtract(result.pointB, result.pointA), scale(normal, -depth));
    }
  });

  it("preserves both signs across contact on turned hulls", () => {
    const original = hull(point(1.07, 0.5, 0.27));
    const a = { ...original, points: [...original.points, original.points[0]!] };
    const b = hull(point(0.5, 0.61, 0.68));
    const rotation = axisAngle(point(1, 2, 3), 35);
    const read = prepareShapePairContact(a, b);
    for (const distance of [-1e-12, 0, 1e-12]) {
      const position = rotate(rotation, point(1.57 + distance, 0.04, -0.09));
      const result = read({ ...ORIGIN, rotation }, { position, rotation });
      close(result.distance, distance, 1e-14);
      if (distance !== 0) assert.equal(Math.sign(result.distance), Math.sign(distance));
    }
  });

  it("reuses both placed frames for nested rotated boxes", () => {
    const rotation = axisAngle(point(1, 2, 3), 35);
    const local = { position: point(-0.1, 0.2, 0.15), rotation: axisAngle(point(1, 2, 3), -20) };
    const combined = multiply(rotation, local.rotation);
    const offset = rotate(combined, point(0.1, 0.15, 0.05));
    const read = prepareShapePairContact(
      box(point(0.8, 0.6, 0.4), local),
      box(point(0.35, 0.3, 0.2), local),
    );
    const result = read({ position: point(), rotation }, { position: offset, rotation });
    // In the shared local frame the inner box must move 0.8 + 0.35 - 0.1 = 1.05
    // along X, 0.6 + 0.3 - 0.15 = 0.75 along Y or 0.4 + 0.2 - 0.05 = 0.55 along
    // Z to clear the outer box; Z is the least overlap.
    const normal = rotate(combined, point(0, 0, 1));
    close(result.distance, -0.55);
    vector(result.normal, normal);
    vector(subtract(result.pointB, result.pointA), scale(normal, -0.55));
  });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function pose(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function sphere(radius: number): IAutoMoviePhysicalShapeSphere {
  return { kind: "sphere", id: "sphere", material: "solid", radius, transform: ORIGIN };
}

function box(halfExtents: IAutoMovieVector3, transform = ORIGIN): IAutoMoviePhysicalShapeBox {
  return { kind: "box", id: "box", material: "solid", halfExtents, transform };
}

function hull(half: IAutoMovieVector3): IAutoMoviePhysicalShapeHull {
  const points: IAutoMovieVector3[] = [];
  for (const x of [-half.x, half.x])
    for (const y of [-half.y, half.y]) for (const z of [-half.z, half.z]) points.push(point(x, y, z));
  return { kind: "hull", id: "hull", material: "solid", points, transform: ORIGIN };
}

function axisAngle(axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion {
  const length = Math.hypot(axis.x, axis.y, axis.z);
  const half = (degrees * Math.PI) / 360;
  const s = Math.sin(half) / length;
  return { x: axis.x * s, y: axis.y * s, z: axis.z * s, w: Math.cos(half) };
}

function multiply(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

function rotate(q: IAutoMovieQuaternion, v: IAutoMovieVector3): IAutoMovieVector3 {
  const t = point(2 * (q.y * v.z - q.z * v.y), 2 * (q.z * v.x - q.x * v.z), 2 * (q.x * v.y - q.y * v.x));
  return point(
    v.x + q.w * t.x + (q.y * t.z - q.z * t.y),
    v.y + q.w * t.y + (q.z * t.x - q.x * t.z),
    v.z + q.w * t.z + (q.x * t.y - q.y * t.x),
  );
}

function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function subtract(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return point(a.x - b.x, a.y - b.y, a.z - b.z);
}

function scale(a: IAutoMovieVector3, k: number): IAutoMovieVector3 {
  return point(a.x * k, a.y * k, a.z * k);
}

function close(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);
}

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  close(actual.x, expected.x);
  close(actual.y, expected.y);
  close(actual.z, expected.z);
}
