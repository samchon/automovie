import assert from "node:assert/strict";
import { it } from "vitest";
import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlaceShapeSupport } from "../support/preparePlaceShapeSupport";
import { prepareReadShapeSupport } from "../support/prepareReadShapeSupport";
import { physicalShapePenetration } from "./physicalShapePenetration";

it("recovers the box overlap along the separating axis using prepared world support", () => {
  const pose: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const box: IAutoMoviePhysicalShapeBox = {
    id: "box",
    kind: "box",
    material: "solid",
    halfExtents: { x: 1, y: 1, z: 1 },
    transform: pose,
  };
  const place = preparePlaceShapeSupport(box);
  const support = prepareReadShapeSupport(box);
  const first = support(place(pose));
  const second = support(place({ ...pose, position: { x: 1.5, y: 0.1, z: 0.2 } }));
  const overlap = physicalShapePenetration(first, second);
  assert(overlap !== null);
  assert(Math.abs(overlap.depth - 0.5) < 1e-12);
  assert(Math.abs(overlap.normal.x - 1) < 1e-12);
  assert(Math.abs(overlap.pointA.x - 1) < 1e-12);
  assert(Math.abs(overlap.pointB.x - 0.5) < 1e-12);

  const apart = support(place({ ...pose, position: { x: 2.5, y: 0.1, z: 0.2 } }));
  assert.equal(physicalShapePenetration(first, apart), null);
});

it("keeps the witnesses finite where only a later support shows how far a body reaches", () => {
  // Two flat pyramids on one wide triangle. The first support, along +x, is the near tip.
  const wide: number = 2 ** 300;
  const corners: readonly IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    { x: -2, y: 0, z: 0 },
    { x: 0, y: -wide, z: -wide },
    { x: 0, y: 2 * wide, z: -wide },
    { x: 0, y: -wide, z: 2 * wide },
  ];
  const dot = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => a.x * b.x + a.y * b.y + a.z * b.z;
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const size of [1, 1 / wide]) {
    const points: readonly IAutoMovieVector3[] = corners.map(({ x, y, z }) => ({
      x: x * size, y: y * size, z: z * size,
    }));
    const overlap = physicalShapePenetration(
      (d) => points.reduce((best, point) => dot(point, d) > dot(best, d) ? point : best),
      () => origin,
    );
    assert(overlap !== null);
    // The sides rise so little that the origin leaves by the near tip, one size along +x.
    assert(Math.abs(overlap.depth / size - 1) < 1e-12, `depth ${overlap.depth}`);
    assert(Math.abs(overlap.normal.x - 1) < 1e-12);
    const { x, y, z } = overlap.pointA;
    assert(Math.hypot(x / size - 1, y / size, z / size) < 1e-12, `witness ${x} ${y} ${z}`);
    assert.equal(Math.hypot(overlap.pointB.x, overlap.pointB.y, overlap.pointB.z), 0);
  }
});
