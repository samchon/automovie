import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCanonicalBodyReflectRotation } from "./humanCanonicalBodyReflectRotation";

describe("humanCanonicalBodyReflectRotation", () => {
  const reflect = (v: IAutoMovieVector3): IAutoMovieVector3 => ({ x: v.z, y: v.y, z: v.x });

  test("conjugates a rotation by the x-z swap: R' (S v) = S (R v)", () => {
    const half: number = 0.35;
    const q: IAutoMovieQuaternion = { x: Math.sin(half) * 0.6, y: Math.sin(half) * 0.8, z: 0, w: Math.cos(half) };
    const turned: IAutoMovieQuaternion = humanCanonicalBodyReflectRotation(q);
    for (const v of [
      { x: 1, y: 0, z: 0 },
      { x: 0.2, y: -0.5, z: 0.9 },
    ]) {
      const a: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(turned, reflect(v));
      const b: IAutoMovieVector3 = reflect(AutoMovieEngineQuaternion.rotateVector(q, v));
      assert.ok(Math.abs(a.x - b.x) < 1e-15 && Math.abs(a.y - b.y) < 1e-15 && Math.abs(a.z - b.z) < 1e-15);
    }
  });

  test("keeps the identity", () => {
    assert.deepEqual(humanCanonicalBodyReflectRotation({ x: 0, y: 0, z: 0, w: 1 }), { x: -0, y: -0, z: -0, w: 1 });
  });
});
