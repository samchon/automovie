import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { turnXYZ } from "./turnXYZ";

function near(q: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void {
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(q[key] - expected[key]) <= 1e-15, `${key}: ${q[key]}`);
}

test("a turn about one axis leaves the others out", (): void => {
  near(turnXYZ({}), { x: 0, y: 0, z: 0, w: 1 });
  near(turnXYZ({ x: 90 }), { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 });
});

test("the turns follow each other about X, the moved Y and the moved Z", (): void => {
  // qX(90) qY(90) = (1/2, 1/2, 1/2, 1/2); the other order would give z the other sign.
  near(turnXYZ({ x: 90, y: 90 }), { x: 0.5, y: 0.5, z: 0.5, w: 0.5 });
  // qY(90) qZ(90) = (1/2, 1/2, 1/2, 1/2).
  near(turnXYZ({ y: 90, z: 90 }), { x: 0.5, y: 0.5, z: 0.5, w: 0.5 });
});
