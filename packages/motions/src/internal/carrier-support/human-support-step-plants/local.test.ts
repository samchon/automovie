import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISurface } from "./ISurface";
import { local } from "./local";

const SURFACE: ISurface = {
  origin: { x: 2, y: 0.4, z: -1 },
  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
  width: 0.6,
  depth: 1.2,
};

describe("local", () => {
  test("undoes the surface's placement of a local point", () => {
    for (const point of [
      { x: 0, y: 0, z: 0 },
      { x: 0.3, y: 0.1, z: -0.5 },
      { x: -1, y: 2, z: 4 },
    ] satisfies IAutoMovieVector3[]) {
      const world: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        SURFACE.origin,
        AutoMovieEngineQuaternion.rotateVector(SURFACE.rotation, point),
      );
      assert.ok(vclose(local(SURFACE, world), point));
    }
  });

  test("reads world axes through a quarter turn about up", () => {
    // A quarter turn about +Y carries local +Z onto world +X.
    assert.ok(
      vclose(local(SURFACE, { x: 3, y: 0.4, z: -1 }), { x: 0, y: 0, z: 1 }),
    );
  });
});
