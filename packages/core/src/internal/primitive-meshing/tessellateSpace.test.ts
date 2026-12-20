import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieHeightRule,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieTessellation,
} from "@automovie/interface";

import { AutoMovieGeometryPrimitiveMeshingOperations as SharedPrimitiveMeshing } from "@automovie/geometry";
const tessellateSpace = SharedPrimitiveMeshing.tessellateSpace;
const tessellateSurface = SharedPrimitiveMeshing.tessellateSurface;

const RULE: IAutoMovieHeightRule.IGraded = {
  kind: "graded",
  extent: { x: 0, z: 0, width: 4, depth: 4 },
  relief: { kind: "plane", originHeight: 0, slopeX: 0.25, slopeZ: 0 },
  beds: [],
  tolerance: 0.05,
};

function square(
  id: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  height?: IAutoMovieHeightRule,
): IAutoMovieSurface {
  return {
    id,
    kind: "floor",
    polygon: [
      { x, y: 0, z },
      { x: x + width, y: 0, z },
      { x: x + width, y: 0, z: z + depth },
      { x, y: 0, z: z + depth },
    ],
    ...(height === undefined ? { anchor: { x, y: 1, z } } : { height }),
  };
}

describe("tessellateSpace", (): void => {
  test("draws every surface as it is drawn alone, one rule shared or copied", (): void => {
    const copy: IAutoMovieHeightRule.IGraded = JSON.parse(
      JSON.stringify(RULE),
    ) as IAutoMovieHeightRule.IGraded;
    const space: IAutoMovieSpace = {
      id: "ground",
      surfaces: [
        square("west", 0, 0, 2, 2, RULE),
        square("east", 2, 0, 2, 2, RULE),
        square("north", 0, 2, 4, 2, copy),
        square("pad", 5, 0, 1, 1),
        square("line", 7, 0, 1, 0, RULE),
      ],
      walkable: [],
    };
    const meshes: readonly (IAutoMovieTessellation | null)[] =
      tessellateSpace(space);
    assert.equal(meshes.length, space.surfaces.length);
    space.surfaces.forEach((surface: IAutoMovieSurface, i: number): void => {
      assert.deepStrictEqual(meshes[i], tessellateSurface(surface));
    });
    assert.notEqual(meshes[0], null);
    assert.equal(meshes[4], null);
  });
});
