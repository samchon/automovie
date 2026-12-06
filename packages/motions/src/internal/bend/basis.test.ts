import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { basis } from "./basis";

describe("basis", () => {
  test("takes +Y to the normal and +Z to the direction square to it", () => {
    const cases = [
      { normal: AutoMovieEngineVector3.normalize({ x: 1, y: 1, z: 0 }), forward: { x: 0, y: 0, z: 1 } },
      { normal: { x: 0, y: 0, z: -1 }, forward: { x: 1, y: 0, z: 0 } },
      { normal: AutoMovieEngineVector3.normalize({ x: 0.2, y: 0.9, z: -0.4 }), forward: AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.cross({ x: 0.2, y: 0.9, z: -0.4 }, { x: 1, y: 0, z: 0 })) },
    ];
    for (const { normal, forward } of cases) {
      const q = basis(normal, forward);
      assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(q, { x: 0, y: 1, z: 0 }), normal, 1e-12));
      assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(q, { x: 0, y: 0, z: 1 }), forward, 1e-12));
    }
  });

  test("returns a unit rotation", () => {
    const q = basis(AutoMovieEngineVector3.normalize({ x: -1, y: 2, z: 1 }), AutoMovieEngineVector3.normalize({ x: 1, y: 0, z: 1 }));
    assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) < 1e-15);
  });
});
