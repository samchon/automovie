import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { projectFurnishingRect } from "./projectFurnishingRect";

const BOX = { minX: -1, maxX: 1, minZ: -0.5, maxZ: 0.5 };
const yaw = (degrees: number) => AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees);

function near(actual: typeof BOX, expected: typeof BOX): void {
  for (const key of ["minX", "maxX", "minZ", "maxZ"] satisfies (keyof typeof BOX)[])
    assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-12, `${key}: ${actual[key]} is not ${expected[key]}`);
}

test("swaps a box's spans after a quarter turn", (): void => {
  near(projectFurnishingRect(BOX, yaw(90)), { minX: -0.5, maxX: 0.5, minZ: -1, maxZ: 1 });
  near(projectFurnishingRect(BOX, yaw(0)), BOX);
});

test("encloses a box turned 45 degrees in a square of side (w + d)/√2", (): void => {
  const half: number = 1.5 / Math.SQRT2;
  near(projectFurnishingRect(BOX, yaw(45)), { minX: -half, maxX: half, minZ: -half, maxZ: half });
});
