import type {
  IAutoMoviePhysicalShape, IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import { prepareOpeningBlockers } from "./prepareOpeningBlockers";

/** Unit quaternions, each exact in decimals. */
const TURNS: readonly IAutoMovieQuaternion[] = [
  { x: 0, y: 0, z: 0, w: 1 },
  { x: 0, y: 0.6, z: 0, w: 0.8 },
  { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
  { x: 0.36, y: 0.48, z: 0, w: 0.8 },
];

const dot = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => a.x * b.x + a.y * b.y + a.z * b.z;

/** The axes of a turned frame in the frame around it. */
function axes({ x, y, z, w }: IAutoMovieQuaternion): readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] {
  return [
    { x: 1 - 2 * (y * y + z * z), y: 2 * (x * y + w * z), z: 2 * (x * z - w * y) },
    { x: 2 * (x * y - w * z), y: 1 - 2 * (x * x + z * z), z: 2 * (y * z + w * x) },
    { x: 2 * (x * z + w * y), y: 2 * (y * z - w * x), z: 1 - 2 * (x * x + y * y) },
  ];
}

/** The extent of a solid along a direction, from its center. A round one reaches 0.5 % further. */
function reach(shape: IAutoMoviePhysicalShape, along: IAutoMovieVector3): readonly [number, number] {
  const [x, y, z] = axes(shape.transform.rotation).map((axis) => dot(axis, along)) as [number, number, number];
  if (shape.kind === "hull") {
    const places: readonly number[] = shape.points.map((point) => point.x * x + point.y * y + point.z * z);
    return [Math.min(...places), Math.max(...places)];
  }
  const half: number = shape.kind === "box"
    ? shape.halfExtents.x * Math.abs(x) + shape.halfExtents.y * Math.abs(y) + shape.halfExtents.z * Math.abs(z)
    : 1.005 * shape.radius + (shape.kind === "capsule" ? shape.halfLength * Math.abs(y) : 0);
  return [-half, half];
}

/** The solids whose extents across and up the wall meet a passage 0.9 m wide and 2 m high. */
function scan(shapes: readonly IAutoMoviePhysicalShape[], wall: IAutoMovieTransform): readonly string[] {
  const [across, up] = axes(wall.rotation);
  const meets = (shape: IAutoMoviePhysicalShape, along: IAutoMovieVector3, low: number, high: number): boolean => {
    const place: number = dot(shape.transform.position, along) - dot(wall.translation, along);
    const [least, most] = reach(shape, along);
    return place + most > low && place + least < high;
  };
  return shapes.filter((shape) => meets(shape, across, -0.45, 0.45) && meets(shape, up, 0, 2)).map(({ id }) => id);
}

const opening = (worldFrame: IAutoMovieTransform) => ({
  worldFrame, basePassage: [[-0.45, 0], [0.45, 0], [0.45, 2], [-0.45, 2]] as const,
});

function solid(i: number): IAutoMoviePhysicalShape {
  const size: number = 0.05 + 0.01 * (i % 7);
  const rest = {
    id: `solid ${i}`, material: "wood",
    transform: {
      position: { x: 3 + (((i * 7) % 13) - 6) * 0.37, y: 0.5 + (((i * 5) % 9) - 2) * 0.41, z: -2 + (((i * 11) % 17) - 8) * 0.29 },
      rotation: TURNS[i % 4]!,
    },
  } as const;
  const kind: number = i % 5;
  if (kind === 0) return { ...rest, kind: "box", halfExtents: { x: size, y: 2 * size, z: 3 * size } };
  if (kind === 1) return { ...rest, kind: "sphere", radius: size };
  if (kind === 2) return { ...rest, kind: "capsule", radius: size, halfLength: 2 * size };
  return {
    ...rest, kind: "hull",
    points: [{ x: 0, y: 0, z: 0 }, { x: 3 * size, y: 0, z: 0 }, { x: 0, y: 2 * size, z: 0 }, { x: 0, y: 0, z: size }],
  };
}

test("the solids kept for a turned wall are those of a scan over all of them", (): void => {
  for (const count of [3, 60, 120]) {
    const shapes: readonly IAutoMoviePhysicalShape[] = Array.from({ length: count }, (_, i) => solid(i));
    const select = prepareOpeningBlockers(shapes);
    let kept: number = 0;
    for (const rotation of TURNS) {
      const wall: IAutoMovieTransform = { ...identity(), translation: { x: 3, y: 0.5, z: -2 }, rotation };
      const found: readonly string[] = select(opening(wall)).map(({ id }) => id);
      assert.deepEqual(found, scan(shapes, wall));
      kept += found.length;
    }
    if (count > 3) assert.ok(kept > 0 && kept < TURNS.length * count);
  }
});

test("a query tests the solids of the nodes that it meets, and none of a separated set", (): void => {
  const row = (count: number, x: number, step: number): readonly IAutoMoviePhysicalShape[] =>
    Array.from({ length: count }, (_, i): IAutoMoviePhysicalShape => ({
      id: String(i), kind: "box", material: "wood", halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
      transform: { position: { x: x + i * step, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }));
  // Each comparison of bounds adds with directed rounding, which reads two magnitudes for a sum.
  const read = (shapes: readonly IAutoMoviePhysicalShape[]): { readonly work: number; readonly kept: number } => {
    const select = prepareOpeningBlockers(shapes);
    const magnitudes = vi.spyOn(Math, "abs");
    try {
      const kept: number = select(opening(identity())).length;
      return { work: magnitudes.mock.calls.length, kept };
    } finally {
      magnitudes.mockRestore();
    }
  };
  // A side of a node takes three sums, each with one more reading where it rounds, and three coefficients.
  const node: number = 4 * (3 * 3 + 3);
  for (const depth of [4, 5]) {
    // The halves end at four solids, so a set of 4 times 2^depth has 2^depth leaves.
    const shapes = row(4 * 2 ** depth, 0, 2);
    // A query of one solid has no node, so these are the readings of a scan.
    const each: readonly number[] = shapes.map((shape) => read([shape]).work);
    const scanned: number = each.reduce((sum, work) => sum + work, 0);
    const one: number = Math.max(...each);
    const away = read(row(shapes.length, 10, 2));
    assert.equal(away.kept, 0);
    assert.ok(away.work <= node + one, `${depth}: ${away.work} of ${node + one}`);
    // Only the solid at the origin meets the passage, and both halves are read at each level.
    const near = read(shapes);
    const bound: number = (1 + 2 * depth) * node + 4 * one;
    assert.equal(near.kept, 1);
    assert.ok(near.work <= bound, `${depth}: ${near.work} of ${bound}`);
    assert.ok(scanned > bound, `${depth}: ${scanned} of ${bound}`);
    assert.equal(read(row(shapes.length, 0, 0)).kept, shapes.length);
  }
});

test("a moved solid is found at its new place, and its return gives the first answer", (): void => {
  const shapes: readonly IAutoMoviePhysicalShape[] = Array.from({ length: 40 }, (_, i) => solid(i));
  const wall: IAutoMovieTransform = { ...identity(), translation: { x: 3, y: 0.5, z: -2 }, rotation: TURNS[1]! };
  const first = prepareOpeningBlockers(shapes)(opening(wall));
  const place = (position: IAutoMovieVector3): readonly IAutoMoviePhysicalShape[] =>
    shapes.map((shape, i) => i === 7 ? { ...shape, transform: { ...shape.transform, position } } : shape);
  const met = place({ x: 3, y: 1.5, z: -2 });
  const away = place({ x: 30, y: 1.5, z: 20 });
  assert.ok(scan(met, wall).includes("solid 7"));
  assert.ok(!scan(away, wall).includes("solid 7"));
  for (const moved of [met, away])
    assert.deepEqual(prepareOpeningBlockers(moved)(opening(wall)).map(({ id }) => id), scan(moved, wall));
  assert.deepEqual(prepareOpeningBlockers(shapes)(opening(wall)), first);
  assert.deepEqual(prepareOpeningBlockers(structuredClone(shapes))(opening(wall)), first);
});
