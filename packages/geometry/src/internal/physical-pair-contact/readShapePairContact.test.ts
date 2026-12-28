import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareContactShape } from "./prepareContactShape";
import { CONTACT_CONVEX_CORE } from "./CONTACT_CONVEX_CORE";
import { createContactGjkWorkspace } from "./createContactGjkWorkspace";
import { readShapePairContact } from "./readShapePairContact";

const ORIGIN: IAutoMovieRigidTransform = {
  position: point(),
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("readShapePairContact", () => {
  it("certifies separated points on the centre axis in one support pair through slow motion", () => {
    const counts = [4, 8].map((count) => {
      const shape = prepareContactShape({
        kind: "box", id: "block", material: "solid", transform: ORIGIN,
        halfExtents: point(1, 1, 1),
      }, true);
      let calls = 0;
      const core = shape[CONTACT_CONVEX_CORE]!;
      assert.equal(core.kind, "box");
      const counted = {
        ...shape, [CONTACT_CONVEX_CORE]: { ...core, get hx() { ++calls; return 1; } },
      };
      const workspace = createContactGjkWorkspace();
      for (let i = 0; i < count; ++i) {
        const x = 3 + i / 1024;
        const pose = { ...ORIGIN, position: point(x) };
        const answer = readShapePairContact(counted, shape, ORIGIN, pose, undefined, workspace);
        assert.deepEqual(answer, readShapePairContact(shape, shape, ORIGIN, pose));
        assert.equal(answer.distance, x - 2);
        vector(answer.normal, point(1));
        vector(subtract(answer.pointB, answer.pointA), point(x - 2));
      }
      return calls;
    });
    assert.deepEqual(counts, [4, 8]);
  });

  it("keeps the overlap and its witnesses in metres across extreme coordinate scales", () => {
    for (const unit of [1e-120, 1e-80, 1, 1e80, 1e120]) {
      const box = prepareContactShape({
        kind: "box", id: "box", material: "solid", transform: ORIGIN, halfExtents: point(unit, unit, unit),
      }, false);
      const contact = readShapePairContact(box, box, ORIGIN, { ...ORIGIN, position: point(unit, 0, 0) });
      close(contact.distance / unit, -1);
      close(contact.pointA.x / unit, 1);
      close(contact.pointB.x / unit, 0);
      vector(scale(subtract(contact.pointB, contact.pointA), 1 / unit), point(-1, 0, 0));
    }
  });

  it("reaches the separating plane on a hull larger than the initial expansion workspace", () => {
    // A centrally symmetric prism's difference with itself is its double.
    // The nearest faces of that double are two apothems from the origin.
    for (const sides of [8, 128, 256]) {
      const points: IAutoMovieVector3[] = [];
      for (let i = 0; i < sides; ++i) {
        const angle = 2 * Math.PI * i / sides;
        for (const z of [2, -2]) points.push(point(Math.cos(angle), Math.sin(angle), z));
      }
      const prism = prepareContactShape({
        kind: "hull", id: "prism", material: "solid", transform: ORIGIN, points,
      }, false);
      const contact = readShapePairContact(prism, prism, ORIGIN, ORIGIN);
      close(contact.distance, -2 * Math.cos(Math.PI / sides));
      vector(subtract(contact.pointB, contact.pointA), scale(contact.normal, contact.distance));
    }
  });

  it("keeps the capsule and slab witnesses on the actual surfaces", () => {
    const slab = prepareContactShape({
      kind: "box",
      id: "slab",
      material: "solid",
      halfExtents: point(0.035, 0.004, 0.075),
      transform: ORIGIN,
    }, false);
    const radius = 0.006;
    const tilt = axisAngle(point(0, 0, 1), 30);
    const turn = axisAngle(point(1, 2, 3), 5);
    // The capsule's core end reaches halfLength·cos(tilt) below its centre,
    // so the depth is the slab half-thickness plus that reach plus the radius.
    for (const [base, rotation, halfLength, reach] of [
      [ORIGIN.rotation, tilt, 0.004, Math.cos(Math.PI / 6)],
      [turn, turn, 0.008, 1],
    ] as const) {
      const capsule = prepareContactShape({
        kind: "capsule",
        id: "capsule",
        material: "solid",
        radius,
        halfLength,
        transform: ORIGIN,
      }, false);
      const contact = readShapePairContact(
        slab,
        capsule,
        { ...ORIGIN, rotation: base },
        { ...ORIGIN, rotation },
      );
      close(contact.distance, -(0.004 + halfLength * reach + radius));
      const slabWitness = rotate(inverse(base), contact.pointA);
      close(Math.abs(slabWitness.y), 0.004);
      const local = rotate(inverse(rotation), contact.pointB);
      close(Math.hypot(local.x, Math.max(0, Math.abs(local.y) - halfLength), local.z), radius);
      vector(
        subtract(contact.pointB, contact.pointA),
        scale(contact.normal, contact.distance),
      );
    }
  });

  it("uses supplied bounds to obtain separated diagonal witnesses", () => {
    // Unit cubes offset by (0, 3, 3) are √2 apart between their facing edges.
    const shape = prepareContactShape({
      kind: "box",
      id: "box",
      material: "solid",
      halfExtents: point(1, 1, 1),
      transform: ORIGIN,
    }, false);
    const offset: IAutoMovieRigidTransform = { ...ORIGIN, position: point(0, 3, 3) };
    let reads = 0;
    const result = readShapePairContact(
      shape,
      shape,
      ORIGIN,
      {
        ...offset,
        get position() {
          ++reads;
          return offset.position;
        },
      },
      [shape.bounds(ORIGIN), shape.bounds(offset)],
    );
    close(result.distance, Math.SQRT2);
    close(result.pointA.y, 1);
    close(result.pointA.z, 1);
    close(result.pointB.y, 2);
    close(result.pointB.z, 2);
    vector(subtract(result.pointB, result.pointA), point(0, 1, 1));
    assert.ok(reads <= 2);
  });

  it("solves shallow sphere-box overlap where the sphere centre stays outside the box", () => {
    const ball = prepareContactShape({
      kind: "sphere",
      id: "ball",
      material: "solid",
      radius: 0.25,
      transform: ORIGIN,
    }, false);
    const slab = prepareContactShape({
      kind: "box",
      id: "slab",
      material: "solid",
      halfExtents: point(0.5, 0.5, 0.5),
      transform: ORIGIN,
    }, false);
    // Sphere centre at x = 0.6 is 0.1 m outside the x = 0.5 box face,
    // so signed distance is 0.1 - 0.25 = -0.15 along (-1, 0, 0).
    const contact = readShapePairContact(
      ball,
      slab,
      { ...ORIGIN, position: point(0.6, 0, 0) },
      ORIGIN,
    );
    close(contact.distance, -0.15);
    vector(contact.normal, point(-1, 0, 0));
    vector(contact.pointA, point(0.35, 0, 0));
    vector(contact.pointB, point(0.5, 0, 0));
  });

  it("solves separated and overlapping rotated convex hulls consistently", () => {
    const corners: IAutoMovieVector3[] = [];
    for (const x of [-0.2, 0.2])
      for (const y of [-0.15, 0.15])
        for (const z of [-0.1, 0.1]) corners.push(point(x, y, z));
    const hull = prepareContactShape({
      kind: "hull",
      id: "hull",
      material: "solid",
      points: corners,
      transform: ORIGIN,
    }, false);
    const rot = axisAngle(point(1, 2, 3), 27);
    const sep = readShapePairContact(
      hull,
      hull,
      { position: point(), rotation: rot },
      { position: rotate(rot, point(0.65, 0.02, -0.01)), rotation: rot },
    );
    close(sep.distance, 0.25);
    vector(sep.normal, rotate(rot, point(1, 0, 0)));
    vector(
      subtract(sep.pointB, sep.pointA),
      scale(sep.normal, sep.distance),
    );

    const lap = readShapePairContact(
      hull,
      hull,
      { position: point(), rotation: rot },
      { position: rotate(rot, point(0.32, 0.02, -0.01)), rotation: rot },
    );
    close(lap.distance, -0.08);
    vector(lap.normal, rotate(rot, point(1, 0, 0)));
    vector(
      subtract(lap.pointB, lap.pointA),
      scale(lap.normal, lap.distance),
    );
  });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function axisAngle(axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion {
  const length = Math.hypot(axis.x, axis.y, axis.z);
  const half = (degrees * Math.PI) / 360;
  const s = Math.sin(half) / length;
  return { x: axis.x * s, y: axis.y * s, z: axis.z * s, w: Math.cos(half) };
}

function inverse(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}

function rotate(q: IAutoMovieQuaternion, v: IAutoMovieVector3): IAutoMovieVector3 {
  const t = point(2 * (q.y * v.z - q.z * v.y), 2 * (q.z * v.x - q.x * v.z), 2 * (q.x * v.y - q.y * v.x));
  return point(
    v.x + q.w * t.x + (q.y * t.z - q.z * t.y),
    v.y + q.w * t.y + (q.z * t.x - q.x * t.z),
    v.z + q.w * t.z + (q.x * t.y - q.y * t.x),
  );
}

function subtract(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return point(a.x - b.x, a.y - b.y, a.z - b.z);
}

function scale(a: IAutoMovieVector3, k: number): IAutoMovieVector3 {
  return point(a.x * k, a.y * k, a.z * k);
}

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);
}

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  close(actual.x, expected.x);
  close(actual.y, expected.y);
  close(actual.z, expected.z);
}
