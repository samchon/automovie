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
  it("preserves polyhedral overlap, midpoint and exactly placed capsule witnesses below a world tick", () => {
    const x = 2 ** 54;
    const frame = pose(point(x));
    const left = box(point(0.5, 0.5, 0.5), pose(point(2)));
    const right = box(left.halfExtents, pose(point(2.5)));
    const capsule = { ...sphere(0.5), kind: "capsule" as const, halfLength: 0.25 };
    const thin = box(point(0.5 - 2 ** -54, 0.5, 0.5), right.transform);
    for (const reverse of [false, true]) {
      const meet = reverse ? prepareShapePairContact(right, left) : prepareShapePairContact(left, right);
      const overlap = meet(frame, frame);
      assert.equal(overlap.distance, -0.5);
      assert.equal(overlap.normal.x, reverse ? -1 : 1);
      assert.equal(overlap.midpoint?.x, x + 4);
      assert.equal((reverse ? overlap.pointB : overlap.pointA).x, x + 4);
      assert.equal((reverse ? overlap.pointA : overlap.pointB).x, x);
      const apart = reverse ? prepareShapePairContact(thin, capsule) : prepareShapePairContact(capsule, thin);
      const bounds = { near: 0, far: 0, distance: 0 };
      assert.equal(apart(frame, frame, 1.5, bounds), null);
      assert.deepEqual(bounds, { near: 1.5, far: 1.5 + Number.EPSILON, distance: 1.5 });
      const hit = apart(frame, frame, bounds.far);
      assert.ok(hit);
      assert.equal((reverse ? hit.pointA : hit.pointB).x, x + 4);
      assert.equal((reverse ? hit.pointB : hit.pointA).x, x);
    }
  });

  it("keeps mixed placement, witnesses and directed cutoffs below a translation tick", () => {
    const failures: string[] = [];
    for (const x of [0, 2 ** 54]) {
      const frame = pose(point(x));
      for (const [a, b, distance, near, far] of [
        [2, 2.5, -0.5, -0.5, -0.5],
        [0, 2, 1, 1, 1],
        [-(2 ** -54), 2, 1, 1, 1 + Number.EPSILON],
        [2 ** -57, 0.875, -0.125, -0.125 - 2 ** -55, -0.125],
      ] as const) {
        const ball = { ...sphere(0.5), transform: pose(point(a)) };
        const tube = { ...ball, kind: "capsule" as const, halfLength: 0.25 };
        const half = point(0.5, 0.5, 0.5);
        const block = box(half, pose(point(b)));
        const polyhedron = { ...hull(half), transform: block.transform };
        for (const solid of [block, polyhedron])
          for (const shape of [ball, tube])
            for (const reverse of [false, true]) {
              const read = reverse ? prepareShapePairContact(solid, shape) : prepareShapePairContact(shape, solid);
              const gap = { distance: NaN, near: NaN, far: NaN };
              const hit = read(frame, frame, distance, gap);
              const full = read(frame, frame);
              if (gap.distance !== distance || gap.near !== near || gap.far !== far ||
                  (hit === null) !== (far > distance) || full.distance !== distance ||
                  full.normal.x !== (reverse ? -1 : 1) ||
                  full.midpoint?.x !== x + (a + b) / 2 ||
                  (reverse ? full.pointB : full.pointA).x !== x + (a + 0.5) ||
                  (reverse ? full.pointA : full.pointB).x !== x + (b - 0.5))
                failures.push(JSON.stringify({ x, a, b, reverse, solid: solid.kind, shape: shape.kind, gap, full }));
            }
      }
    }
    assert.deepEqual(failures, []);
  });

  it("retains the directed round gap for strict inspection even on a prediction miss", () => {
    const ball = sphere(0.5);
    const tube = { ...ball, kind: "capsule" as const, halfLength: 1 };
    const gap = { distance: 99, near: 99, far: 99 };
    for (const first of [ball, tube])
      for (const second of [ball, tube]) {
        const read = prepareShapePairContact(first, second);
        const right = pose(point(0.875));
        for (const sign of [1, 0, -1]) {
          const hit = read(pose(point(sign * 2 ** -57)), right, -0.125, gap);
          assert.equal(hit === null, sign < 0);
          assert.equal(gap.distance, -0.125);
          assert.equal(gap.near, sign > 0 ? -0.125 - 2 ** -55 : -0.125);
          assert.equal(gap.far, sign < 0 ? -0.125 + 2 ** -56 : -0.125);
        }
      }
    const block = prepareShapePairContact(ball, box(point(1, 1, 1)));
    const far = pose(point(4));
    assert.equal(block(ORIGIN, far, 0, gap), null);
    const distance = block(ORIGIN, far).distance;
    assert.deepEqual(gap, { near: distance, far: distance, distance });
  });

  it("compares unrounded capsule predictions and projects both halves of the axis difference", () => {
    const capsule = { ...sphere(0.5), kind: "capsule" as const, halfLength: 1 };
    for (const y of [-3, 3]) {
      const hit = prepareShapePairContact(capsule, capsule)(ORIGIN, pose(point(0, y, 0)));
      assert.equal(hit.distance, 0);
      vector(hit.normal, point(0, Math.sign(y), 0));
      vector(hit.pointA, point(0, 1.5 * Math.sign(y), 0));
      vector(hit.pointB, hit.pointA);
    }
    const tilted = { ...capsule, transform: {
      position: point(), rotation: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
    } };
    const read = prepareShapePairContact(capsule, tilted);
    for (const sign of [-1, 1]) {
      const first = pose(point(sign * 2 ** -54));
      const second = pose(point(2, 0.5, -0.75));
      const hit = read(first, second);
      assert.equal(hit.distance, 1);
      vector(hit.normal, point(1));
      vector(hit.pointB, point(1.5, 0.5, 0));
      assert.equal(read(first, second, 1) === null, sign < 0);
    }
  });

  it("projects capsule axes before rounding away a shared translation", () => {
    for (const x of [0, 2 ** 54, -(2 ** 54)])
      for (const [a, b, gap] of [[2, 2.5, -0.5], [0, 2, 1]] as const)
        for (const otherCapsule of [false, true])
          for (const reverse of [false, true]) {
            const capsule = (offset: number) => ({
              ...sphere(0.5), kind: "capsule" as const, halfLength: 1, transform: pose(point(offset)),
            });
            const first = capsule(a);
            const second = otherCapsule ? capsule(b) : { ...sphere(0.5), transform: pose(point(b)) };
            const read = reverse ? prepareShapePairContact(second, first) : prepareShapePairContact(first, second);
            const frame = pose(point(x));
            const hit = read(frame, frame);
            assert.equal(hit.distance, gap);
            vector(hit.normal, point(reverse ? -1 : 1));
            assert.equal((reverse ? hit.pointB : hit.pointA).x, x + (a + 0.5));
            assert.equal((reverse ? hit.pointA : hit.pointB).x, x + (b - 0.5));
            assert.equal(hit.midpoint?.x, x + (a + b) / 2);
            assert.deepEqual(read(frame, frame, gap), hit);
            assert.equal(read(frame, frame, gap - Number.EPSILON), null);
          }
  });

  it("keeps the chosen local X witness on coincident spheres below a translation tick", () => {
    const shape = { ...sphere(0.5), transform: pose(point(2)) };
    const frame = pose(point(2 ** 54));
    const hit = prepareShapePairContact(shape, shape)(frame, frame);
    vector(hit.normal, point(1));
    assert.equal(hit.pointA.x, 2 ** 54 + 4);
    assert.equal(hit.pointB.x, 2 ** 54);
  });

  it("keeps the signed sphere gap and direction below a common translation tick", () => {
    const ball = (x: number) => ({ ...sphere(0.5), transform: pose(point(x)) });
    for (const x of [0, 2 ** 54, -(2 ** 54)])
      for (const [a, b, gap] of [[2, 2.5, -0.5], [0, 2, 1], [2.5, 2, -0.5]] as const) {
        const read = prepareShapePairContact(ball(a), ball(b));
        const frame = pose(point(x));
        const contact = read(frame, frame);
        assert.equal(contact.distance, gap);
        vector(contact.normal, point(Math.sign(b - a)));
        assert.equal(contact.pointA.x, x + (a + 0.5 * Math.sign(b - a)));
        assert.equal(contact.pointB.x, x + (b - 0.5 * Math.sign(b - a)));
        assert.equal(contact.midpoint?.x, x + (a + b) / 2);
        assert.deepEqual(read(frame, frame, gap), contact);
      }
  });

  it("compares the sphere prediction before rounding the signed gap", () => {
    const read = prepareShapePairContact(sphere(0.5), sphere(0.5));
    const far = pose(point(2));
    for (const sign of [-1, 0, 1]) {
      const near = pose(point(sign * 2 ** -54));
      assert.equal(read(near, far).distance, 1);
      assert.equal(read(near, far, 1) === null, sign < 0);
    }
  });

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
