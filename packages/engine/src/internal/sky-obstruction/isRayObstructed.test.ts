import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieAnalysisSolid } from "@automovie/interface";
import { isRayObstructed } from "./isRayObstructed";

function slab(id: string, low: number, high: number): IAutoMovieAnalysisSolid {
  return {
    id,
    planes: [
      { normal: { x: 1, y: 0, z: 0 }, offset: high },
      { normal: { x: -1, y: 0, z: 0 }, offset: -low },
    ],
  };
}

describe("isRayObstructed", (): void => {
  const origin = { x: 0, y: 0, z: 0 };
  const direction = { x: 1, y: 0, z: 0 };

  test("an empty list obstructs nothing", (): void => {
    assert.equal(isRayObstructed({ origin, direction, solids: [], maxDistance: 10 }), false);
  });

  test("any one solid within reach obstructs the ray", (): void => {
    const solids: IAutoMovieAnalysisSolid[] = [slab("far", 20, 21), slab("near", 4, 5)];
    assert.equal(isRayObstructed({ origin, direction, solids, maxDistance: 10 }), true);
    assert.equal(isRayObstructed({ origin, direction, solids, maxDistance: 3 }), false);
  });
});
