import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { rotateVector } from "../rotation/quaternion";
import { add } from "../vectors/vector3";
import { restExtent } from "./restExtent";

/** A box of eight corners and twelve faces, with a ninth vertex that no face names. */
const corners: IAutoMovieVector3[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: i & 1 ? 2 : -1, y: i & 2 ? 3 : 0, z: i & 4 ? 0.5 : -4 }));
const faces: number[] = [0, 1, 3, 0, 3, 2, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 3, 7, 1, 7, 5];
const transform = {
  translation: { x: 5, y: -2, z: 1 },
  rotation: { x: 0.5, y: 0.5, z: -0.5, w: 0.5 },
  scale: { x: 2, y: 1, z: 0.25 },
};

test("a rest extent reads each drawn vertex once, whatever faces share it", (): void => {
  const boxOf = (points: readonly IAutoMovieVector3[], indices: number[] | null) => {
    let reads: number = 0;
    const positions = new Proxy(points.flatMap(({ x, y, z }) => [x, y, z]), {
      get: (list, key, self): unknown => {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(list, key, self);
      },
    });
    const part = { geometry: { type: "mesh", mesh: { positions, indices } }, transform } as unknown as IAutoMovieModelPart;
    return { box: restExtent([part]), reads };
  };
  const { translation, rotation, scale } = transform;
  const world = corners.map(({ x, y, z }) =>
    add(translation, rotateVector(rotation, { x: scale.x * x, y: scale.y * y, z: scale.z * z })));
  const span = (pick: (...values: number[]) => number) =>
    ({ x: pick(...world.map(({ x }) => x)), y: pick(...world.map(({ y }) => y)), z: pick(...world.map(({ z }) => z)) });
  const [low, high] = [span(Math.min), span(Math.max)];

  const shared = boxOf([...corners, { x: 1e3, y: 1e3, z: 1e3 }], faces);
  const loose = boxOf(faces.map((i) => corners[i]!), null);
  for (const { box } of [shared, loose])
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(Math.abs(box.min[axis] - low[axis]) < 1e-12 && Math.abs(box.max[axis] - high[axis]) < 1e-12, axis);
  assert.deepEqual(shared.box, loose.box);
  assert.equal(shared.reads, 3 * corners.length);
  assert.equal(loose.reads, 3 * faces.length);

  assert.throws(() => boxOf(corners, []), /No finite mesh extent/);
  assert.throws(() => restExtent([]), /No model parts/);
});
