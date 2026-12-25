import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSurface, IAutoMovieTessellation, IAutoMovieVector3 } from "@automovie/interface";

import { tessellatePolygons } from "./tessellatePolygons";

const p = (x: number, z: number): IAutoMovieVector3 => ({ x, y: 0, z });

describe("tessellatePolygons", (): void => {
  test("welds shared plan vertices, lifts them by the height rule and fans each polygon upward", (): void => {
    const surface: IAutoMovieSurface = { id: "deck", kind: "platform", polygon: [], height: { kind: "constant", value: 2 } };
    const mesh: IAutoMovieTessellation = tessellatePolygons(surface, [
      [p(0, 0), p(1, 0), p(1, 1)],
      [p(0, 0), p(1, 1), p(0, 1)],
    ]);
    assert.deepEqual(mesh.positions, [0, 2, 0, 1, 2, 0, 1, 2, 1, 0, 2, 1]);
    assert.deepEqual(mesh.indices, [0, 2, 1, 0, 3, 2]);
    for (let vertex: number = 0; vertex < 4; ++vertex)
      assert.deepEqual(mesh.normals.slice(3 * vertex, 3 * vertex + 3).map((value: number): number => value + 0), [0, 1, 0]);
  });

  test("follows a ramp's height and fans a quad into two triangles", (): void => {
    const surface: IAutoMovieSurface = { id: "ramp", kind: "ramp", polygon: [], height: { kind: "plane", originHeight: 0, slopeX: 0.5, slopeZ: 0 } };
    const mesh: IAutoMovieTessellation = tessellatePolygons(surface, [[p(0, 0), p(2, 0), p(2, 1), p(0, 1)]]);
    assert.deepEqual(mesh.positions.filter((_: number, at: number): boolean => at % 3 === 1), [0, 1, 1, 0]);
    assert.deepEqual(mesh.indices, [0, 2, 1, 0, 3, 2]);
  });

  test("gives the corners of a piece without area an upward normal", (): void => {
    const surface: IAutoMovieSurface = { id: "edge", kind: "platform", polygon: [], height: { kind: "constant", value: 0 } };
    const mesh: IAutoMovieTessellation = tessellatePolygons(surface, [[p(0, 0), p(1, 0), p(2, 0)]]);
    assert.deepEqual(mesh.normals, [0, 1, 0, 0, 1, 0, 0, 1, 0]);
  });
});
