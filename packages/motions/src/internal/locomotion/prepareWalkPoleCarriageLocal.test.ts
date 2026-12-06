import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWalkPoleCarriageLocal } from "./prepareWalkPoleCarriageLocal";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.abs(actual.x - expected.x) <= 1e-12 &&
      Math.abs(actual.y - expected.y) <= 1e-12 &&
      Math.abs(actual.z - expected.z) <= 1e-12,
    `${actual.x}, ${actual.y}, ${actual.z}`,
  );
}

test("reads a world point in the frame of the root and its heading", () => {
  // A heading turned 90° about +Y carries local +Z to world +X.
  const local: (point: IAutoMovieVector3) => IAutoMovieVector3 = prepareWalkPoleCarriageLocal(
    { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    { x: 1, y: 0, z: 1 },
  );
  near(local({ x: 1, y: 0, z: 1 }), { x: 0, y: 0, z: 0 });
  near(local({ x: 3, y: 0.5, z: 1 }), { x: 0, y: 0.5, z: 2 });
});

test("only moves a point by the root under no turn", () => {
  const local: (point: IAutoMovieVector3) => IAutoMovieVector3 = prepareWalkPoleCarriageLocal(
    { x: 0, y: 0, z: 0, w: 1 },
    { x: 1, y: 2, z: 3 },
  );
  near(local({ x: 2, y: 2, z: 5 }), { x: 1, y: 0, z: 2 });
});
