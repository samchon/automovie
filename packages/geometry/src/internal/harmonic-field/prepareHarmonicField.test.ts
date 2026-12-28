import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { watchMath } from "../test/watchMath";
import type { IHarmonicField } from "./IHarmonicField";
import { prepareHarmonicField } from "./prepareHarmonicField";

/**
 * Pivots that an act factors.
 *
 * A factorization holds each pivot against four roundings of its diagonal, `max(pivot, floor)`.
 * No other greatest value on the way is taken of two lengths so far apart.
 */
function pivots(act: () => void): number {
  return watchMath("max", act).filter(([pivot, floor]) => floor! > 0 && floor! < 1e-12 * pivot!).length;
}

/** A grid of `across` by `along` squares, each cut into two triangles. Places that meet are one vertex. */
interface IGrid {
  positions: number[];
  indices: number[];
  /** The place of a vertex in the grid, each from 0 to 1. */
  at: [number, number][];
}

function grid(
  across: number,
  along: number,
  place: (u: number, v: number) => AutoMovieVector3Tuple,
): IGrid {
  const positions: number[] = [];
  const indices: number[] = [];
  const at: [number, number][] = [];
  const known: Map<string, number> = new Map();
  const net: number[] = [];
  for (let j: number = 0; j <= along; ++j)
    for (let i: number = 0; i <= across; ++i) {
      const point: AutoMovieVector3Tuple = place(i / across, j / along);
      const key: string = point
        .map((x: number): number => Math.round(1e9 * x) + 0)
        .join();
      if (!known.has(key)) {
        known.set(key, at.length);
        positions.push(...point);
        at.push([i / across, j / along]);
      }
      net.push(known.get(key)!);
      if (i === 0 || j === 0) continue;
      const [a, b, c, d]: number[] = [
        net.length - across - 3, net.length - across - 2, net.length - 1, net.length - 2,
      ].map((k: number): number => net[k]!);
      for (const corners of [[a!, b!, c!], [a!, c!, d!]])
        if (new Set(corners).size === 3) indices.push(...corners);
    }
  return { positions, indices, at };
}

const TURN: number = 2 * Math.PI;

/** An open sheet, a tube open at both ends and a closed ball. */
const MESHES: Readonly<Record<string, IGrid>> = {
  sheet: grid(7, 5, (u: number, v: number): AutoMovieVector3Tuple => [u, v, 0]),
  tube: grid(16, 6, (u: number, v: number): AutoMovieVector3Tuple => [
    Math.cos(TURN * u),
    2 * v,
    Math.sin(TURN * u),
  ]),
  ball: grid(16, 8, (u: number, v: number): AutoMovieVector3Tuple => {
    const ring: number = Math.sin(Math.PI * v);
    return [
      ring * Math.cos(TURN * u),
      -Math.cos(Math.PI * v),
      ring * Math.sin(TURN * u),
    ];
  }),
};

/** The rounding of some hundred rows of values up to 3. */
const ERROR: number = 1e-12;

/** The rows of the vertices between the first and the last ring of a grid. */
function between(mesh: IGrid): IHarmonicField {
  const free: Uint8Array = Uint8Array.from(
    mesh.at,
    ([, v]: [number, number]): number => (v > 0.01 && v < 0.99 ? 1 : 0),
  );
  return prepareHarmonicField({ ...mesh, free });
}

function extend(
  field: IHarmonicField,
  value: (vertex: number) => number,
): Float64Array {
  const load: Float64Array = new Float64Array(field.vertices.length);
  field.boundary.row.forEach((row: number, e: number): void => {
    load[row] =
      load[row]! + field.boundary.weight[e]! * value(field.boundary.vertex[e]!);
  });
  return field.solve(load, 1);
}

describe("prepareHarmonicField", (): void => {
  test("one factor serves every load, and each answer stands for itself", (): void => {
    let field!: IHarmonicField;
    assert.equal(pivots(() => {
      field = between(MESHES.sheet!);
      const zeros = new Float64Array(field.vertices.length);
      assert.deepEqual(field.solve(zeros, 1), zeros);
    }), 0);
    const answers: Float64Array[] = [];
    const answer = (channels: number): void => {
      const load: Float64Array = new Float64Array(field.vertices.length * channels);
      field.boundary.row.forEach((row: number, e: number): void => {
        load[channels * row + channels - 1]! += field.boundary.weight[e]!;
      });
      const before: Float64Array = load.slice();
      const first: Float64Array = field.solve(load, channels);
      assert.deepEqual(load, before);
      const kept: Float64Array = first.slice();
      first.fill(-2);
      assert.deepEqual(field.solve(load, channels), kept);
      answers.push(kept.filter((_: number, k: number): boolean => k % channels === channels - 1));
    };
    // The first load factors one pivot for each row, and no later one factors any.
    assert.deepEqual([1, 3, 4, 7].map((channels) => pivots(() => answer(channels))), [field.vertices.length, 0, 0, 0]);
    // The last channel holds the same field in each batch, whatever stands beside it.
    for (const one of answers) assert.deepEqual(one, answers[0]);
  });

  describe.each(Object.entries(MESHES))("%s", (_: string, mesh: IGrid): void => {
    const field: IHarmonicField = between(mesh);

    test("keeps one value where every fixed vertex has it", (): void => {
      for (const value of [2, -3])
        for (const found of extend(field, (): number => value))
          assert.ok(Math.abs(found - value) < ERROR);
      assert.deepEqual(field.unanchored, []);
    });

    test("stays between the values of the two ends and rises from one to the other", (): void => {
      const found: Float64Array = extend(
        field,
        (vertex: number): number => mesh.at[vertex]![1],
      );
      const rings: Map<number, number> = new Map();
      found.forEach((value: number, row: number): void => {
        assert.ok(value > 0 && value < 1);
        const ring: number = mesh.at[field.vertices[row]!]![1];
        rings.set(ring, Math.max(rings.get(ring) ?? 0, value));
      });
      const highest: number[] = [...rings]
        .sort((a: [number, number], b: [number, number]): number => a[0] - b[0])
        .map(([, value]: [number, number]): number => value);
      highest.slice(1).forEach((value: number, i: number): void => {
        assert.ok(value > highest[i]!);
      });
    });
  });

  test("gives back a linear function on a flat sheet", (): void => {
    const mesh: IGrid = MESHES.sheet!;
    const inside = ([u, v]: [number, number]): boolean =>
      u > 0.01 && u < 0.99 && v > 0.01 && v < 0.99;
    const field: IHarmonicField = prepareHarmonicField({
      ...mesh,
      free: mesh.at.map((at: [number, number]): number => Number(inside(at))),
    });
    assert.equal(field.vertices.length, mesh.at.filter(inside).length);
    const linear = (vertex: number): number =>
      2.5 * mesh.at[vertex]![0] - 1.75 * mesh.at[vertex]![1] + 0.4;
    extend(field, linear).forEach((value: number, row: number): void => {
      assert.ok(Math.abs(value - linear(field.vertices[row]!)) < ERROR);
    });
  });

  test("runs along a tube by the share of its length, all the way round", (): void => {
    const mesh: IGrid = MESHES.tube!;
    const field: IHarmonicField = between(mesh);
    const share = (vertex: number): number => mesh.at[vertex]![1];
    extend(field, share).forEach((value: number, row: number): void => {
      assert.ok(Math.abs(value - share(field.vertices[row]!)) < ERROR);
    });
  });

  test("tells a part without a fixed vertex and gives it zero", (): void => {
    // Two apart triangles: the first has one fixed corner, the second none.
    const field: IHarmonicField = prepareHarmonicField({
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 0, 0, 6, 0, 0, 5, 1, 0],
      indices: [0, 1, 2, 3, 4, 5],
      free: [0, 1, 1, 1, 1, 1],
    });
    assert.deepEqual(
      field.unanchored.map((row: number): boolean => field.vertices[row]! >= 3),
      [true],
    );
    let extended!: Float64Array;
    // The two free corners of the first triangle, and none of the part that stands free.
    assert.equal(pivots(() => {
      extended = extend(field, (): number => 4);
    }), 2);
    extended.forEach((value: number, row: number): void => {
      const expected: number = field.vertices[row]! < 3 ? 4 : 0;
      assert.ok(Math.abs(value - expected) < 1e-9);
    });
    const load = new Float64Array(5 * 3);
    load[3 * field.row[1]! + 2] = 1;
    let solution!: Float64Array;
    assert.equal(pivots(() => {
      solution = field.solve(load, 3);
    }), 0);
    assert.ok(Math.abs(solution[3 * field.row[1]! + 2]! - 2) < ERROR);
    for (let i = 3; i <= 5; ++i)
      assert.deepEqual([...solution.slice(3 * field.row[i]!, 3 * field.row[i]! + 3)], [0, 0, 0]);
  });

  test("leaves out a triangle without area and a vertex without an edge", (): void => {
    const positions: number[] = [
      0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 0, 3, 0, 0, 9, 9, 9,
    ];
    const free: number[] = [1, 0, 0, 0, 1, 1];
    const field: IHarmonicField = prepareHarmonicField({
      positions,
      // The second triangle lies on one line.
      indices: [0, 1, 2, 1, 3, 4],
      free,
    });
    assert.deepEqual(field.vertices, [0]);
    assert.deepEqual([...field.row], [0, -1, -1, -1, -1, -1]);
  });

  test("computes triangle 2*area once per triangle instead of three times", (): void => {
    const mesh: IGrid = MESHES.sheet!;
    const triCount: number = mesh.indices.length / 3;
    const free: Uint8Array = Uint8Array.from(
      mesh.at,
      ([, v]: [number, number]): number => (v > 0.01 && v < 0.99 ? 1 : 0),
    );
    const origSqrt: (x: number) => number = Math.sqrt;
    let sqrtCalls: number = 0;
    Math.sqrt = (x: number): number => {
      ++sqrtCalls;
      return origSqrt(x);
    };
    try {
      const field = prepareHarmonicField({ ...mesh, free });
      assert.ok(field.vertices.length > 0);
    } finally {
      Math.sqrt = origSqrt;
    }
    // At most 1 sqrt per triangle (old code computed hypotBinary64 up to 3x per triangle -> ~196 calls on 70 tris).
    assert.ok(
      sqrtCalls <= triCount,
      `expected <= ${triCount} sqrt calls (1 per triangle), got ${sqrtCalls}`,
    );
  });
});
