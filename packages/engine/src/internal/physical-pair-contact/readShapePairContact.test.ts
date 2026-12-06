import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareShapeContact } from "./prepareShapeContact";
import { readShapePairContact } from "./readShapePairContact";

const ORIGIN: IAutoMovieRigidTransform = {
  position: point(),
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("readShapePairContact", () => {
  it("keeps the capsule and slab witnesses on the actual surfaces", () => {
    const slab = prepareShapeContact({
      kind: "box",
      id: "slab",
      material: "solid",
      halfExtents: point(0.035, 0.004, 0.075),
      transform: ORIGIN,
    });
    const radius = 0.006;
    const tilt = axisAngle(point(0, 0, 1), 30);
    const turn = axisAngle(point(1, 2, 3), 5);
    // The capsule's core end reaches halfLength·cos(tilt) below its centre,
    // so the depth is the slab half-thickness plus that reach plus the radius.
    for (const [base, rotation, halfLength, reach] of [
      [ORIGIN.rotation, tilt, 0.004, Math.cos(Math.PI / 6)],
      [turn, turn, 0.008, 1],
    ] as const) {
      const capsule = prepareShapeContact({
        kind: "capsule",
        id: "capsule",
        material: "solid",
        radius,
        halfLength,
        transform: ORIGIN,
      });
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
    const shape = prepareShapeContact({
      kind: "box",
      id: "box",
      material: "solid",
      halfExtents: point(1, 1, 1),
      transform: ORIGIN,
    });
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
