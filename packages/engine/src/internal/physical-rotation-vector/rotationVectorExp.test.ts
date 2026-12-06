import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rotationVectorExp } from "./rotationVectorExp";
import { rotationVectorLog } from "./rotationVectorLog";

describe("rotationVectorExp", () => {
  test("turns π/2 about +Z into the unit quaternion (0, 0, sin π/4, cos π/4)", () => {
    const q = rotationVectorExp({ x: 0, y: 0, z: Math.PI / 2 });
    assert.ok(Math.abs(q.z - Math.SQRT1_2) < 1e-15);
    assert.ok(Math.abs(q.w - Math.SQRT1_2) < 1e-15);
    assert.equal(q.x, 0);
    assert.equal(q.y, 0);
  });

  test("inverts the logarithm inside the open half turn", () => {
    const vectors: IAutoMovieVector3[] = [
      { x: 0.3, y: -0.2, z: 0.1 },
      { x: -1.1, y: 0.4, z: 2.0 },
      { x: 0, y: 3.0, z: 0 },
    ];
    for (const v of vectors) {
      const back = rotationVectorLog(rotationVectorExp(v));
      assert.ok(Math.abs(back.x - v.x) < 1e-12);
      assert.ok(Math.abs(back.y - v.y) < 1e-12);
      assert.ok(Math.abs(back.z - v.z) < 1e-12);
    }
  });

  test("maps the zero vector to the identity", () => {
    assert.deepEqual(rotationVectorExp({ x: 0, y: 0, z: 0 }), { x: 0, y: 0, z: 0, w: 1 });
  });
});
