import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieDisplaceSurface, IAutoMovieSubdivisionSurface } from "@automovie/interface";

import { displaceSurface } from "./displaceSurface";

// One unit quad on z = 0 facing +z.
const quad = (): IAutoMovieSubdivisionSurface => ({
  positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
  limitPositions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
  faces: [0, 1, 2, 3],
  normals: [0, 0, 1],
  normalFaces: [0, 0, 0, 0],
  uvs: null,
  uvFaces: null,
  parameters: [],
});

const near = (actual: readonly number[], expected: readonly number[], label: string): void =>
  assert.ok(actual.every((x: number, i: number): boolean => Math.abs(x - expected[i]!) < 1e-15), `${label}: ${actual}`);

/** The displaced surface where nothing is wrong with it. */
const displace = (props: IAutoMovieDisplaceSurface.IProps): IAutoMovieSubdivisionSurface => {
  const result = displaceSurface(props);
  assert.equal(result.success, true);
  return result.value;
};

describe("displaceSurface", (): void => {
  test("lifts every vertex along its normal and keeps an unchanged face's normal", (): void => {
    const source: IAutoMovieSubdivisionSurface = quad();
    const lifted: IAutoMovieSubdivisionSurface = displace({ surface: source, heights: [0.5, 0.5, 0.5, 0.5] });
    assert.deepEqual(lifted.limitPositions, [0, 0, 0.5, 1, 0, 0.5, 1, 1, 0.5, 0, 1, 0.5]);
    assert.deepEqual(lifted.positions, lifted.limitPositions);
    assert.deepEqual(lifted.normals, [0, 0, 1]);
    assert.deepEqual(source.limitPositions, quad().limitPositions);
  });

  test("turns a normal by the change of its quads' area vectors", (): void => {
    const tilted: IAutoMovieSubdivisionSurface = displace({ surface: quad(), heights: [1, 0, 0, 0] });
    // The diagonals' cross product goes from (0, 0, 2) to (1, 1, 2).
    near(tilted.normals, [1 / Math.sqrt(6), 1 / Math.sqrt(6), 2 / Math.sqrt(6)], "normal");
  });

  test("moves a fold vertex along the sum of its distinct normals", (): void => {
    const fold: IAutoMovieSubdivisionSurface = {
      ...quad(),
      positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, -1, 0, 0, -1],
      limitPositions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, -1, 0, 0, -1],
      faces: [0, 1, 2, 3, 0, 5, 4, 3],
      normals: [0, 0, 1, 1, 0, 0],
      normalFaces: [0, 0, 0, 0, 1, 1, 1, 1],
    };
    const moved: IAutoMovieSubdivisionSurface = displace({ surface: fold, heights: [Math.SQRT2, 0, 0, 0, 0, 0] });
    near(moved.limitPositions.slice(0, 3), [1, 0, 1], "fold vertex");
  });

  test("keeps a vertex without a height in place and tells the count", (): void => {
    const result = displaceSurface({ surface: quad(), heights: [1, 1, 1] });
    assert.deepEqual(result.value.limitPositions, [0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0]);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path, value }) => [path, value]), [["$input.heights", 3]]);
  });

  test("gives the surface that turns over, with the normal of its quads, and names that normal", (): void => {
    // Pushed along +x, the first corner passes the opposite edge: at 3 the quad
    // faces -z, at 2 it has no area left.
    const sideways: IAutoMovieSubdivisionSurface = { ...quad(), normals: [1, 0, 0] };
    for (const [height, normal] of [[3, [0, 0, -1]], [2, [1, 0, 0]]] satisfies [number, number[]][]) {
      const result = displaceSurface({ surface: sideways, heights: [height, 0, 0, 0] });
      assert.deepEqual(result.value.limitPositions.slice(0, 3), [height, 0, 0]);
      near(result.value.normals, normal, `normal at ${height}`);
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map(({ path, value }) => [path, value]), [["$input.heights", [0]]]);
    }
  });

  test("keeps a vertex whose normals cancel out in place and names it", (): void => {
    const pressed: IAutoMovieSubdivisionSurface = {
      ...quad(),
      faces: [0, 1, 2, 3, 0, 3, 2, 1],
      normals: [0, 0, 1, 0, 0, -1],
      normalFaces: [0, 0, 0, 0, 1, 1, 1, 1],
    };
    const result = displaceSurface({ surface: pressed, heights: [1, 0, 0, 0] });
    assert.deepEqual(result.value.limitPositions, pressed.limitPositions);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path, value }) => [path, value]), [["$input.surface.normals", [0]]]);
  });

  test("skips quad area work when all four corner heights of a quad are zero", (): void => {
    // 16-quad flat grid with all zero heights.
    const positions: number[] = [];
    const faces: number[] = [];
    const normalFaces: number[] = [];
    for (let j: number = 0; j <= 4; ++j)
      for (let i: number = 0; i <= 4; ++i)
        positions.push(i, j, 0);
    for (let j: number = 0; j < 4; ++j)
      for (let i: number = 0; i < 4; ++i) {
        const a: number = j * 5 + i;
        faces.push(a, a + 1, a + 6, a + 5);
        normalFaces.push(0, 0, 0, 0);
      }
    const base: IAutoMovieSubdivisionSurface = {
      positions,
      limitPositions: positions.slice(),
      faces,
      normals: [0, 0, 1],
      normalFaces,
      uvs: null,
      uvFaces: null,
      parameters: [],
    };
    let faceReads: number = 0;
    const tracked: IAutoMovieSubdivisionSurface = {
      ...base,
      faces: new Proxy(faces, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++faceReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    const res = displaceSurface({
      surface: tracked,
      heights: new Array<number>(25).fill(0),
    });
    assert.equal(res.success, true);
    assert.deepEqual(res.value.normals, [0, 0, 1]);
    // 64 face corner reads for direction loop only (old code read faces again in quad area loop -> 128 reads).
    assert.ok(faceReads <= 64, `expected <= 64 face reads when all heights are zero, got ${faceReads}`);
  });
});
