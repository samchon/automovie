import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sagDirection } from "./sagDirection";

/** Whether two vectors agree within rounding. */
function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return (
    Math.abs(a.x - b.x) < 1e-12 &&
    Math.abs(a.y - b.y) < 1e-12 &&
    Math.abs(a.z - b.z) < 1e-12
  );
}

describe("sagDirection", () => {
  test("sags a level cord straight along gravity", () => {
    assert.ok(
      near(sagDirection({ x: 2, y: 0, z: 0 }, { x: 0, y: -9.81, z: 0 }), {
        x: 0,
        y: -1,
        z: 0,
      }),
    );
  });

  test("sags a slanted cord along gravity's part across the chord", () => {
    // The chord rises at 45°; gravity's component across it points down-forward.
    const sag: IAutoMovieVector3 = sagDirection(
      { x: 1, y: 1, z: 0 },
      { x: 0, y: -9.81, z: 0 },
    );
    assert.ok(near(sag, { x: Math.SQRT1_2, y: -Math.SQRT1_2, z: 0 }));
  });

  test("falls back to the least parallel basis axis for a cord along gravity", () => {
    assert.ok(
      near(sagDirection({ x: 0, y: 2, z: 0 }, { x: 0, y: -9.81, z: 0 }), {
        x: 1,
        y: 0,
        z: 0,
      }),
    );
    assert.ok(
      near(sagDirection({ x: 0.5, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }), {
        x: 0,
        y: 1,
        z: 0,
      }),
    );
  });
});
