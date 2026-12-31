import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findAttributeViolatingVertices } from "./findAttributeViolatingVertices";
import { prepareAttributeSurface } from "./prepareAttributeSurface";

// A unit square whose corners 0 to 3 go round it. The source has the diagonal
// from 0 to 2 and the candidate the one from 1 to 3, over the same four vertices.
const SQUARE: IAutoMovieMesh = {
  positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
  indices: [0, 1, 2, 0, 2, 3],
  normals: null,
  uvs: null,
  skin: null,
};
const FLIPPED: readonly number[] = [0, 1, 3, 1, 2, 3];

type IAnswer = ReturnType<typeof findAttributeViolatingVertices>;

/** Offer the square with its other diagonal. */
function flip(
  attributes: Partial<IAutoMovieMesh>,
  bend: number = 0,
  imageTurns?: ReadonlyMap<number, number>,
): IAnswer {
  const mesh: IAutoMovieMesh = { ...SQUARE, ...attributes };
  return findAttributeViolatingVertices(
    mesh,
    prepareAttributeSurface(mesh.positions, mesh.indices!),
    [0, 1, 2, 3],
    FLIPPED,
    bend,
    1e-6,
    imageTurns,
  );
}

function sorted(vertices: readonly number[]): number[] {
  return [...vertices].sort((a: number, b: number): number => a - b);
}

/** Give the corners 1 and 3 a value and the corners 0 and 2 none, in the first of some members. */
function alternate(value: number, stride: number): number[] {
  return [0, value, 0, value].flatMap((first: number): number[] =>
    Array.from({ length: stride }, (_: unknown, k: number): number => (k === 0 ? first : 0)),
  );
}

describe("findAttributeViolatingVertices", (): void => {
  test("refuses a flipped diagonal that changes what lies between kept vertices", (): void => {
    // The middle holds the mean of the diagonal's ends, so it changes from 0 to the value.
    for (const [limit, attributes] of [
      [1.5e-4, (value: number) => ({ colors: alternate(value, 3) })],
      [1e-4, (value: number) => ({ reliefWeights: alternate(value, 1) })],
    ] as const) {
      assert.deepEqual(sorted(flip(attributes(1)).violating), [0, 1, 2, 3]);
      assert.deepEqual(sorted(flip(attributes(1.001 * limit)).violating), [0, 1, 2, 3]);
      assert.deepEqual(flip(attributes(0.999 * limit)).violating, []);
    }
  });

  test("keeps a flipped diagonal under attributes that are linear over the square", (): void => {
    assert.deepEqual(
      flip({
        colors: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
        reliefWeights: [0, 0.25, 1, 0.75],
        uvs: [0, 0, 1, 0, 1, 1, 0, 1],
        normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
      }, 0, new Map([[0, 16]])),
      { certified: true, violating: [], maxNormalAngleDegrees: 0, maxVertexNormalAngleDegrees: 0 },
    );
  });

  test("holds a coordinate set to the image that reads it and to its repetition", (): void => {
    const slide = (value: number, turns: ReadonlyMap<number, number>): readonly number[] =>
      flip({ uvs: alternate(value, 2) }, 0, turns).violating;
    for (const turns of [1, 16]) {
      const read: ReadonlyMap<number, number> = new Map([[0, turns]]);
      assert.deepEqual(slide(0.999e-4 / turns, read), [], `${turns} below`);
      assert.deepEqual(sorted(slide(1.001e-4 / turns, read)), [0, 1, 2, 3], `${turns} above`);
    }
    // A set that no image reads shows nothing, and an image of the second set reads that one.
    assert.deepEqual(slide(1, new Map()), []);
    const second = (set: number): readonly number[] => flip({
      uvs: [0, 0, 1, 0, 1, 1, 0, 1], moreUvs: [alternate(1, 2)],
    }, 0, new Map([[set, 1]])).violating;
    assert.deepEqual(second(0), []);
    assert.deepEqual(sorted(second(1)), [0, 1, 2, 3]);
  });

  test("bounds the turn of a normal between the vertices", (): void => {
    const angle: number = (10 * Math.PI) / 180;
    const tilted: number[] = [Math.sin(angle), 0, Math.cos(angle)];
    const normals: number[] = [0, 0, 1, ...tilted, 0, 0, 1, ...tilted];
    // The middle turns by the whole 10 degrees. A bend leaves half a degree beside it.
    assert.deepEqual(sorted(flip({ normals }, 9.4).violating), [0, 1, 2, 3]);
    const { violating, maxNormalAngleDegrees, maxVertexNormalAngleDegrees } = flip({ normals }, 10);
    assert.deepEqual(violating, []);
    assert.ok(maxNormalAngleDegrees >= 10 - 1e-9, `${maxNormalAngleDegrees}`);
    assert.ok(maxNormalAngleDegrees <= 10.5, `${maxNormalAngleDegrees}`);
    // No vertex is removed, so none tells of that turn.
    assert.equal(maxVertexNormalAngleDegrees, 0);
  });

  test("names the removed vertices beside a loss where there are any", (): void => {
    // Vertex 4 lies on the side from 0 to 1 and holds the linear value there.
    const mesh: IAutoMovieMesh = {
      ...SQUARE,
      positions: [...SQUARE.positions, 0.25, 0, 0],
      indices: [0, 4, 2, 4, 1, 2, 0, 2, 3],
      reliefWeights: [0, 1, 0, 1, 0.25],
    };
    const source = prepareAttributeSurface(mesh.positions, mesh.indices!);
    assert.deepEqual(
      findAttributeViolatingVertices(mesh, source, [0, 1, 2, 3], FLIPPED, 0, 1e-6).violating,
      [4],
    );
    // With the diagonal of the source nothing between the vertices changes.
    assert.deepEqual(
      findAttributeViolatingVertices(mesh, source, [0, 1, 2, 3], [0, 1, 2, 0, 2, 3], 0, 1e-6).violating,
      [],
    );
    // A removed vertex that itself loses its value is named without the search between.
    assert.deepEqual(
      findAttributeViolatingVertices(
        { ...mesh, reliefWeights: [0, 1, 0, 1, 0.5] }, source, [0, 1, 2, 3], [0, 1, 2, 0, 2, 3], 0, 1e-6,
      ).violating,
      [4],
    );
  });

  test("finds a part of either surface that the other lacks", (): void => {
    // A black triangle, and a white one just above it that only one surface has.
    const mesh: IAutoMovieMesh = {
      ...SQUARE,
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1e-4, 1, 0, 1e-4, 0, 1, 1e-4],
      reliefWeights: [0, 0, 0, 1, 1, 1],
    };
    const both: readonly number[] = [0, 1, 2, 3, 4, 5];
    for (const [source, reduced] of [[both, [0, 1, 2]], [[0, 1, 2], both]] as const)
      assert.deepEqual(
        sorted(findAttributeViolatingVertices(
          mesh, prepareAttributeSurface(mesh.positions, source), both, reduced, 0, 1e-3,
        ).violating),
        [0, 1, 2, 3, 4, 5],
      );
  });

  test("reads a bounded number of values for each triangle", (): void => {
    for (const side of [8, 16]) {
      const at = (i: number, j: number): number => i * (side + 1) + j;
      const positions: number[] = [];
      const colors: number[] = [];
      for (let i: number = 0; i <= side; ++i)
        for (let j: number = 0; j <= side; ++j) {
          positions.push(i, j, 0);
          colors.push(i / side, j / side, 0);
        }
      const indices: number[] = [];
      const flipped: number[] = [];
      for (let i: number = 0; i < side; ++i)
        for (let j: number = 0; j < side; ++j) {
          const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
          indices.push(a, b, c, a, c, d);
          flipped.push(a, b, d, b, c, d);
        }
      let reads: number = 0;
      const counted: number[] = new Proxy(colors, {
        get(values: number[], key: string | symbol, receiver: unknown): unknown {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(values, key, receiver);
        },
      });
      const { violating } = findAttributeViolatingVertices(
        { ...SQUARE, positions, indices, colors: counted },
        prepareAttributeSurface(positions, indices),
        positions.slice(0, positions.length / 3).map((_: number, v: number): number => v),
        flipped,
        0,
        1e-6,
      );
      assert.deepEqual(violating, []);
      // The other diagonal divides a triangle once: three pieces of at most four
      // corners, each with three members of three vertices on either surface.
      const triangles: number = indices.length / 3;
      const most: number = 3 * 4 * 18 * (2 * triangles);
      assert.ok(reads > 0 && reads <= most, `${reads} of ${most}`);
      // Comparing the three corners of each triangle with every other triangle reads more.
      assert.ok(3 * 18 * triangles * triangles > most);
    }
  });
});
