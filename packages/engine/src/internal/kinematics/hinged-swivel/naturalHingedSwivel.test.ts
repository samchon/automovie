import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { naturalHingedSwivel } from "./naturalHingedSwivel";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function near(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `received ${actual}, expected ${expected}`);
}

describe("naturalHingedSwivel", () => {
  test("uses the perpendicular natural pole and refuses collinear or coincident inputs", () => {
    const head: IAutoMovieVector3 = { x: 0, y: 0.3, z: 0 };
    for (const x of [-0.3, 0.3]) {
      const natural = naturalHingedSwivel(ORIGIN, { x, y: 0, z: 0.4 }, head);
      assert.ok(natural);
      near(natural.x, 0);
      near(natural.y, -0.3);
      near(natural.z, 0);
    }
    const ahead = { x: 0, y: 0, z: 0.5 };
    assert.equal(naturalHingedSwivel(ORIGIN, ahead, { x: 0, y: 0, z: 0.25 }), null);
    assert.equal(naturalHingedSwivel(ORIGIN, ORIGIN, head), null);
  });
});
