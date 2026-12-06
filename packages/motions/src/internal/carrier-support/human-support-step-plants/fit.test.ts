import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISurface } from "./ISurface";
import { fit } from "./fit";

const SURFACE: ISurface = {
  origin: { x: 0.5, y: 0.3, z: -1 },
  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
  width: 0.4,
  depth: 1,
};

/** A sole of local corners placed on the surface. */
function sole(
  x: readonly [number, number],
  z: readonly [number, number],
): IAutoMovieVector3[] {
  return [
    { x: x[0], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[0] },
    { x: x[0], y: 0, z: z[1] },
    { x: x[1], y: 0, z: z[1] },
  ].map(
    (p: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        SURFACE.origin,
        AutoMovieEngineQuaternion.rotateVector(SURFACE.rotation, p),
      ),
  );
}

describe("fit", () => {
  test("shifts an overhanging sole just onto the face along the face's axes", () => {
    const footprint: IAutoMovieVector3[] = sole([0.1, 0.3], [0.3, 0.6]);
    const shift: IAutoMovieVector3 | null = fit(SURFACE, footprint);
    assert.ok(shift !== null);
    // Local shift (-0.1, 0, -0.1), turned a quarter about up: local +X is
    // world -Z and local +Z is world +X.
    assert.ok(vclose(shift!, { x: -0.1, y: 0, z: 0.1 }));
  });

  test("leaves a contained sole in place", () => {
    assert.ok(
      vclose(fit(SURFACE, sole([-0.1, 0.1], [-0.2, 0.2]))!, { x: 0, y: 0, z: 0 }),
    );
  });

  test("cannot contain a sole wider than the face", () => {
    assert.equal(fit(SURFACE, sole([-0.3, 0.3], [0, 0.1])), null);
  });
});
