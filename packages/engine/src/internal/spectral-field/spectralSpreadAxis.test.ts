import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { spectralSpreadAxis } from "./spectralSpreadAxis";

describe("spectralSpreadAxis", () => {
  test("is +Y for a horizontal direction", () => {
    assert.deepEqual(spectralSpreadAxis({ x: 1, y: 0, z: 0 }), {
      x: 0,
      y: 1,
      z: 0,
    });
  });

  test("falls back to +X for a vertical direction", () => {
    assert.deepEqual(spectralSpreadAxis({ x: 0, y: 1, z: 0 }), {
      x: 1,
      y: 0,
      z: 0,
    });
  });

  test("tilts from +Y to stay square to an inclined direction", () => {
    // (0, 1, 0) minus its projection on (1, 1, 0) / sqrt 2 is (-1, 1, 0) / 2.
    const axis: IAutoMovieVector3 = spectralSpreadAxis({
      x: Math.SQRT1_2,
      y: Math.SQRT1_2,
      z: 0,
    });
    assert.ok(Math.abs(axis.x + Math.SQRT1_2) <= 1e-15);
    assert.ok(Math.abs(axis.y - Math.SQRT1_2) <= 1e-15);
    assert.equal(axis.z, 0);
  });
});
