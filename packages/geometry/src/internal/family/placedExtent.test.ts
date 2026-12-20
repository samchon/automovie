import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import { placedExtent } from "./placedExtent";

const rest: IAutoMovieModelProducts.IExtent = {
  min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 2, z: 1 },
};

test("bound the station obstacle after scaling about its own origin and translating", (): void => {
  const box: IAutoMovieModelProducts.IExtent = placedExtent(rest, {
    ...identity(), translation: { x: 10, y: 0, z: 0 }, scale: { x: 2, y: 1, z: 1 },
  });
  assert.deepEqual(box, { min: { x: 8, y: 0, z: -1 }, max: { x: 12, y: 2, z: 1 } });
});

test("a quarter turn exchanges the scaled obstacle's horizontal extents", (): void => {
  const box: IAutoMovieModelProducts.IExtent = placedExtent(rest, {
    ...identity(), rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    scale: { x: 3, y: 1, z: 1 },
  });
  assert.ok(Math.abs(box.max.x - box.min.x - 2) < 1e-12);
  assert.ok(Math.abs(box.max.z - box.min.z - 6) < 1e-12);
});
