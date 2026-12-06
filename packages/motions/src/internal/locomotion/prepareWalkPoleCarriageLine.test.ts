import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWalkPoleCarriageLine } from "./prepareWalkPoleCarriageLine";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.abs(actual.x - expected.x) <= 1e-12 &&
      Math.abs(actual.y - expected.y) <= 1e-12 &&
      Math.abs(actual.z - expected.z) <= 1e-12,
    `${actual.x}, ${actual.y}, ${actual.z}`,
  );
}

test("points the pole straight ahead, level and square", () => {
  near(prepareWalkPoleCarriageLine("right")(0, 0), { x: 0, y: 0, z: 1 });
  near(prepareWalkPoleCarriageLine("left")(0, 0), { x: 0, y: 0, z: 1 });
});

test("raises the pole by its elevation", () => {
  near(prepareWalkPoleCarriageLine("right")(30, 0), { x: 0, y: 0.5, z: Math.sqrt(3) / 2 });
  near(prepareWalkPoleCarriageLine("right")(90, 0), { x: 0, y: 1, z: 0 });
});

test("turns the pole across toward the trunk's middle from the carrying side", () => {
  near(prepareWalkPoleCarriageLine("right")(0, 90), { x: 1, y: 0, z: 0 });
  near(prepareWalkPoleCarriageLine("left")(0, 90), { x: -1, y: 0, z: 0 });
  near(prepareWalkPoleCarriageLine("right")(60, 30), { x: 0.25, y: Math.sqrt(3) / 2, z: Math.sqrt(3) / 4 });
});
