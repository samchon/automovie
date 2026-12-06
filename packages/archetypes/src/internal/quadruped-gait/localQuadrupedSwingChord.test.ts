import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { localQuadrupedSwingChord } from "./localQuadrupedSwingChord";

describe("localQuadrupedSwingChord", (): void => {
  test("reads a world point in a turned and moved body frame", (): void => {
    // A quarter turn about +Y carries the body's +X to world -Z.
    const frame: IAutoMovieTransform = {
      translation: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const local: IAutoMovieVector3 = localQuadrupedSwingChord({ x: 1, y: 2, z: 2 }, frame);
    assert.ok(Math.abs(local.x - 1) < 1e-12, String(local.x));
    assert.ok(Math.abs(local.y) < 1e-12, String(local.y));
    assert.ok(Math.abs(local.z) < 1e-12, String(local.z));
  });

  test("subtracts the origin of an unturned frame", (): void => {
    assert.deepEqual(
      localQuadrupedSwingChord({ x: 4, y: 5, z: 6 }, { translation: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } }),
      { x: 3, y: 3, z: 3 },
    );
  });
});
