import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryGravity } from "./AutoMovieGeometryGravity";

describe("AutoMovieGeometryGravity", (): void => {
  test("publishes CGPM standard gravity along canonical -Y as detached vectors", (): void => {
    assert.equal(AutoMovieGeometryGravity.STANDARD, 9.80665);

    const first: IAutoMovieVector3 = AutoMovieGeometryGravity.down();
    assert.deepEqual(first, { x: 0, y: -9.80665, z: 0 });

    first.x = 42;
    first.y = 0;
    first.z = -7;

    const second: IAutoMovieVector3 = AutoMovieGeometryGravity.down();
    assert.notEqual(second, first);
    assert.deepEqual(second, { x: 0, y: -9.80665, z: 0 });
  });
});
