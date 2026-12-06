import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { BEARING } from "./BEARING";
import type { ISurface } from "./ISurface";
import { holds } from "./holds";

const SURFACE: ISurface = {
  origin: { x: 1, y: 0.5, z: 1 },
  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30),
  width: 0.8,
  depth: 1.6,
};

/** A local surface point placed in the world. */
function world(point: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    SURFACE.origin,
    AutoMovieEngineQuaternion.rotateVector(SURFACE.rotation, point),
  );
}

describe("holds", () => {
  test("bears points within its extent and its bearing height", () => {
    for (const point of [
      { x: 0, y: 0, z: 0 },
      { x: 0.39, y: BEARING * 0.9, z: -0.79 },
      { x: -0.39, y: -BEARING * 0.9, z: 0.79 },
    ] satisfies IAutoMovieVector3[])
      assert.equal(holds(SURFACE, world(point)), true);
  });

  test("bears nothing past an edge or beyond its bearing height", () => {
    for (const point of [
      { x: 0.41, y: 0, z: 0 },
      { x: 0, y: 0, z: -0.81 },
      { x: 0, y: BEARING * 1.1, z: 0 },
      { x: 0, y: -BEARING * 1.1, z: 0 },
    ] satisfies IAutoMovieVector3[])
      assert.equal(holds(SURFACE, world(point)), false);
  });
});
