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

test("a rest extent reads each index once, and follows a moved vertex and its return", (): void => {
  const positions: number[] = corners.flatMap(({ x, y, z }) => [x, y, z]);
  const read = (repeats: number) => {
    let reads: number = 0;
    const indices = new Proxy(Array.from({ length: repeats }, () => faces).flat(), {
      get: (list, key, self): unknown => {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(list, key, self);
      },
    });
    const part = { geometry: { type: "mesh", mesh: { positions, indices } } } as unknown as IAutoMovieModelPart;
    return { box: restExtent([part]), reads };
  };
  const rest = { min: { x: -1, y: 0, z: -4 }, max: { x: 2, y: 3, z: 0.5 } };
  assert.deepEqual(read(1), { box: rest, reads: faces.length });
  assert.deepEqual(read(2), { box: rest, reads: 2 * faces.length });
  // The last corner is the greatest on every axis.
  positions.splice(21, 3, 9, 8, 7);
  assert.deepEqual(read(1).box, { min: rest.min, max: { x: 9, y: 8, z: 7 } });
  positions.splice(21, 3, 2, 3, 0.5);
  assert.deepEqual(read(1), { box: rest, reads: faces.length });
});

test("a primitive reaches its analytic support when it is turned, stretched and reflected", (): void => {
  // A turn about Z whose cosine is 0.8 and whose sine is 0.6.
  const rotation = { x: 0, y: 0, z: Math.sqrt(0.1), w: Math.sqrt(0.9) };
  const at = { x: 5, y: -2, z: 1 };
  const [round, raised]: readonly [number, number] = [Math.hypot(1.6, 0.6), Math.hypot(1.2, 0.8)];
  /** The least and greatest place along each axis, from the centre of the shape. */
  const both = (x: number, y: number, z: number) => [[-x, x], [-y, y], [-z, z]];
  for (const [shape, tall, [x, y, z]] of [
    [{ type: "box", width: 1, height: 4, depth: 3 }, 1, both(0.8 + 1.2, 0.6 + 1.6, 0.75)],
    [{ type: "plane", width: 1, depth: 3 }, 1, both(0.8, 0.6, 0.75)],
    [{ type: "sphere", radius: 1 }, 1, both(round, raised, 0.5)],
    [{ type: "capsule", radius: 1, height: 4 }, 1, both(round + 1.2, raised + 1.6, 0.5)],
    [{ type: "cylinder", radius: 1, height: 4 }, 1, both(1.6 + 1.2, 1.2 + 1.6, 0.5)],
    // The base of a cone lies 2 m up its own axis and its apex 2 m down.
    [{ type: "cone", radius: 1, height: 4 }, 1, [[-1.2 - 1.6, 1.2], [-1.6, 1.6 + 1.2], [-0.5, 0.5]]],
    [{ type: "cone", radius: 1, height: 4 }, -1, [[-1.2, 1.2 + 1.6], [-1.6 - 1.2, 1.6], [-0.5, 0.5]]],
  ] as const) {
    const { min, max } = restExtent([{
      geometry: { type: "primitive", shape }, transform: { translation: at, rotation, scale: { x: 2, y: tall, z: 0.5 } },
    }]);
    for (const [read, expected] of [
      [min.x, 5 + x![0]!], [max.x, 5 + x![1]!], [min.y, y![0]! - 2], [max.y, y![1]! - 2], [min.z, 1 + z![0]!], [max.z, 1 + z![1]!],
    ] as const)
      assert.ok(Math.abs(read - expected) < 1e-12, `${shape.type} reaches ${read}, not ${expected}`);
  }
  // A half width stays finite where the whole width does not.
  const wide = restExtent([{
    geometry: { type: "primitive", shape: { type: "box", width: 1.5e308, height: 1, depth: 1 } },
    transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 2, y: 1, z: 1 } },
  }]);
  assert.deepEqual([wide.min.x, wide.max.x], [-1.5e308, 1.5e308]);
});
