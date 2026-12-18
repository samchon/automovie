import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { mergePhysicalHullPoints } from "./mergePhysicalHullPoints";

const CUBE: IAutoMovieVector3[] = [0, 4].flatMap((x) =>
  [0, 4].flatMap((y) => [0, 4].map((z) => ({ x, y, z }))),
);

describe("mergePhysicalHullPoints", () => {
  test("keeps the farther of two copies that differ by rounding", () => {
    const near: IAutoMovieVector3 = { x: 4, y: 4, z: 4 - 1e-15 };
    const far: IAutoMovieVector3 = { x: 4, y: 4 + 1e-15, z: 4 };
    assert.deepEqual(mergePhysicalHullPoints([...CUBE, near, far]), [
      ...CUBE.slice(0, 7),
      far,
    ]);
  });

  test("keeps distinct points, whatever the size of the cloud", () => {
    for (const size of [1e-3, 1, 1e3]) {
      const cloud: IAutoMovieVector3[] = [
        ...CUBE,
        { x: 4, y: 4, z: 4.0001 },
      ].map(({ x, y, z }) => ({ x: x * size, y: y * size, z: z * size }));
      assert.deepEqual(mergePhysicalHullPoints(cloud), cloud);
    }
    assert.deepEqual(mergePhysicalHullPoints([]), []);
  });
});
