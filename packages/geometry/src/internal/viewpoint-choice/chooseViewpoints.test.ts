import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGeometryError, IAutoMovieResult, IAutoMovieViewpointChoice } from "@automovie/interface";

import { chooseViewpoints } from "./chooseViewpoints";

type Point = [number, number, number];
type Mesh = IAutoMovieViewpointChoice.IInput["mesh"] & { indices: number[] };

/** Flat faces, each a fan around its first corner. */
function faces(list: readonly Point[][]): Mesh {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const face of list) {
    const base: number = positions.length / 3;
    for (const point of face) positions.push(...point);
    for (let i: number = 1; i + 1 < face.length; ++i) indices.push(base, base + i, base + i + 1);
  }
  return { positions, indices };
}

/** The inside of a room over a plan, given by its corners and its triangles. */
function room(ring: readonly [number, number][], plan: readonly [number, number, number][], height: number): Mesh {
  const at = (corner: number, y: number): Point => [ring[corner]![0], y, ring[corner]![1]];
  return faces([
    ...ring.map((_: [number, number], i: number): Point[] => {
      const next: number = (i + 1) % ring.length;
      return [at(i, 0), at(i, height), at(next, height), at(next, 0)];
    }),
    ...plan.flatMap(([a, b, c]: [number, number, number]): Point[][] => [
      [at(a, 0), at(b, 0), at(c, 0)],
      [at(a, height), at(c, height), at(b, height)],
    ]),
  ]);
}

const L_ROOM: Mesh = room(
  [[0, 0], [0, 6], [3, 6], [3, 3], [6, 3], [6, 0]],
  [[0, 1, 2], [0, 2, 3], [0, 3, 5], [3, 4, 5]],
  3,
);
const LIMITS = {
  spacing: 0.5,
  reach: { minimum: 0.3, maximum: 8 },
  incidence: (75 * Math.PI) / 180,
  field: (35 * Math.PI) / 180,
  clearance: 0.25,
  candidates: 48,
};

function value(result: IAutoMovieResult<IAutoMovieViewpointChoice.IResult, IAutoMovieGeometryError, null>): IAutoMovieViewpointChoice.IResult {
  assert.ok(result.success);
  return result.value;
}

describe("chooseViewpoints", () => {
  test("reads both wings of an L-shaped room from inside, clear of its walls", () => {
    const { views, area, read, unread } = value(chooseViewpoints({ mesh: L_ROOM, ...LIMITS }));
    // Two horizontal faces of 27 m2 and 24 m of wall, 3 m high.
    assert.ok(Math.abs(area - 126) <= 1e-9);
    assert.equal(read, area);
    assert.deepEqual(unread, []);
    assert.ok(Math.abs(views.reduce((sum: number, view): number => sum + view.area, 0) - area) <= 1e-9);
    for (const { position: { x, y, z } } of views) {
      const gaps: number[] = [x, y, z, 3 - y, 6 - x, 6 - z, x < 3 || z < 3 ? Math.hypot(Math.max(0, 3 - x), Math.max(0, 3 - z)) : -1];
      assert.ok(Math.min(...gaps) >= 0.25 - 1e-9, JSON.stringify({ x, y, z }));
    }
  });

  test("needs fewer views when each shows more, and more when each reaches less", () => {
    const count = (change: Partial<IAutoMovieViewpointChoice.IInput>): number =>
      value(chooseViewpoints({ mesh: L_ROOM, ...LIMITS, ...change })).views.length;
    const plain: number = count({});
    assert.ok(count({ field: Math.PI }) < plain);
    assert.ok(count({ reach: { minimum: 0.3, maximum: 1.5 } }) > plain);
  });

  test("scales with the scene: a doll's house takes the views of the house", () => {
    const small: Mesh = { ...L_ROOM, positions: L_ROOM.positions.map((x: number): number => x / 16) };
    const house = value(chooseViewpoints({ mesh: L_ROOM, ...LIMITS })).views;
    const doll = value(chooseViewpoints({
      mesh: small, ...LIMITS, spacing: 0.5 / 16, reach: { minimum: 0.3 / 16, maximum: 0.5 }, clearance: 0.25 / 16,
    })).views;
    assert.equal(doll.length, house.length);
    for (const [index, { position }] of doll.entries())
      assert.ok(Math.abs(position.x * 16 - house[index]!.position.x) <= 1e-9);
  });

  test("goes around a body and reports the side that nobody can read", () => {
    const corner = (i: number): Point => [i & 1, (i >> 1) & 1, i >> 2];
    // A unit cube seen from outside; its bottom lies on the floor.
    const cube: Mesh = faces([[0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6], [0, 4, 6, 2], [1, 3, 7, 5]].map((face) => face.map(corner)));
    const input = { mesh: cube, ...LIMITS, spacing: 0.3, stands: ({ y }: { y: number }): boolean => y > 0.05 };
    const around = value(chooseViewpoints(input));
    assert.ok(Math.abs(around.area - 6) <= 1e-12 && Math.abs(around.read - 5) <= 1e-9);
    assert.ok(around.unread.length > 0 && around.unread.every(({ triangle, point }): boolean => triangle < 2 && point.y === 0));
    // Only the top is asked for, and a given view already reads it.
    const top = { ...input, triangles: [2, 3] };
    assert.ok(value(chooseViewpoints(top)).views.length >= 1);
    const given = value(chooseViewpoints({ ...top, given: [{ position: { x: 0.5, y: 3, z: 0.5 }, direction: { x: 0, y: -1, z: 0 } }] }));
    assert.deepEqual(given.views, []);
    assert.equal(given.read, given.area);
  });

  test("names the input that cannot hold", () => {
    for (const [change, path] of [
      [{ reach: { minimum: 2, maximum: 2 } }, "$input.reach"],
      [{ spacing: 0 }, "$input.spacing"],
      [{ incidence: 2 }, "$input.incidence"],
      [{ field: 4 }, "$input.field"],
      [{ clearance: -1 }, "$input.clearance"],
      [{ candidates: 0 }, "$input.candidates"],
      [{ triangles: [999] }, "$input.triangles"],
    ] as const) {
      const result = chooseViewpoints({ mesh: L_ROOM, ...LIMITS, ...change });
      assert.ok(!result.success);
      assert.equal(result.errors[0]!.path, path);
    }
  });
});
