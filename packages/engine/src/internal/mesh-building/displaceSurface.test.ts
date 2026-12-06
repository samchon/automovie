import type { IAutoMovieSubdivisionSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

describe("displaceSurface", (): void => {
  test("lifts every vertex along its normal and keeps an unchanged face's normal", (): void => {
    const source: IAutoMovieSubdivisionSurface = quad();
    const lifted: IAutoMovieSubdivisionSurface = displaceSurface({ surface: source, heights: [0.5, 0.5, 0.5, 0.5] });
    assert.deepEqual(lifted.limitPositions, [0, 0, 0.5, 1, 0, 0.5, 1, 1, 0.5, 0, 1, 0.5]);
    assert.deepEqual(lifted.positions, lifted.limitPositions);
    assert.deepEqual(lifted.normals, [0, 0, 1]);
    assert.deepEqual(source.limitPositions, quad().limitPositions);
  });

  test("turns a normal by the change of its quads' area vectors", (): void => {
    const tilted: IAutoMovieSubdivisionSurface = displaceSurface({ surface: quad(), heights: [1, 0, 0, 0] });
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
    const moved: IAutoMovieSubdivisionSurface = displaceSurface({ surface: fold, heights: [Math.SQRT2, 0, 0, 0, 0, 0] });
    near(moved.limitPositions.slice(0, 3), [1, 0, 1], "fold vertex");
  });

  test("refuses a height count other than the vertex count", (): void => {
    assert.throws(() => displaceSurface({ surface: quad(), heights: [1, 1, 1] }), /^Error: displacement needs 4 heights, one per vertex$/);
  });
});
