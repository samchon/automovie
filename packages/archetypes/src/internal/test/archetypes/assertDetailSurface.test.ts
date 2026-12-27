import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSurface } from "./assertDetailSurface";

test("only the joined bodies may share an edge and both still have to close", (): void => {
  const faces: number[] = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
  const one: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
    normals: [-1, -1, -1, 1, 0, 0, 0, 1, 0, 0, 0, 1],
    indices: faces, skin: null, uvs: null,
  };
  assertDetailSurface(one, "plate", false);
  // Turn a second tetrahedron half a turn about their common x edge.
  const indices: number[] = [...faces, ...faces.map((i: number): number => i + 4)];
  const pair: IAutoMovieMesh = {
    ...one,
    positions: [...one.positions, 0, 0, 0, 1, 0, 0, 0, -1, 0, 0, 0, -1],
    normals: [...one.normals!, -1, 1, 1, 1, 0, 0, 0, -1, 0, 0, 0, -1],
    indices,
  };
  assertDetailSurface(pair, "hinge", true);
  assert.throws(() => assertDetailSurface(pair, "plate", false), /plate duplicate oriented edge/);
  assert.throws(() => assertDetailSurface({
    ...pair, indices: indices.slice(0, -3),
  }, "hinge", true), /hinge open edge/);
  assert.throws(() => assertDetailSurface({
    ...one, indices: [0, 1, 2, ...faces.slice(3)],
  }, "plate", false), /plate triangle 0/);
});
