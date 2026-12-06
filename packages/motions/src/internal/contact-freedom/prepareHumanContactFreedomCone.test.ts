import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanContactFreedomCone } from "./prepareHumanContactFreedomCone";

function angle(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const cross: number = Math.hypot(
    a.y * b.z - a.z * b.y,
    a.z * b.x - a.x * b.z,
    a.x * b.y - a.y * b.x,
  );
  return (Math.atan2(cross, a.x * b.x + a.y * b.y + a.z * b.z) * 180) / Math.PI;
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

test("keeps a direction already within the cone", (): void => {
  const toward: IAutoMovieVector3 = { x: Math.sin(0.3), y: Math.cos(0.3), z: 0 };
  assert.equal(prepareHumanContactFreedomCone(30)(UP, toward), toward);
});

test("clamps a direction outside the cone onto its rim, in the plane of the two", (): void => {
  const clamp = prepareHumanContactFreedomCone(30);
  const toward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const rim: IAutoMovieVector3 = clamp(UP, toward);
  assert.ok(Math.abs(angle(UP, rim) - 30) < 1e-9);
  assert.ok(Math.abs(angle(rim, toward) - 60) < 1e-9);
  assert.ok(Math.abs(rim.x) < 1e-12);
});

test("keeps the centre for a direction exactly opposite it, where no plane is defined", (): void => {
  assert.equal(prepareHumanContactFreedomCone(30)(UP, { x: 0, y: -1, z: 0 }), UP);
});
