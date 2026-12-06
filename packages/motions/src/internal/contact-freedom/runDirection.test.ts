import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { runDirection } from "./runDirection";

test("is +X under no rotation and +X carried by the run's rotation otherwise", (): void => {
  assert.ok(vclose(runDirection(AutoMovieEngineQuaternion.identity()), { x: 1, y: 0, z: 0 }, 1e-12));
  // A quarter turn about +Y carries +X to -Z; about +Z, to +Y.
  const about = (axis: { x: number; y: number; z: number }) => AutoMovieEngineQuaternion.prepareAxisAngle(axis)(90);
  assert.ok(vclose(runDirection(about({ x: 0, y: 1, z: 0 })), { x: 0, y: 0, z: -1 }, 1e-12));
  assert.ok(vclose(runDirection(about({ x: 0, y: 0, z: 1 })), { x: 0, y: 1, z: 0 }, 1e-12));
});

test("stays of unit length when the rotation is not quite normalized", (): void => {
  const run = runDirection({ x: 0, y: 0, z: 0, w: 1.01 });
  assert.ok(Math.abs(Math.hypot(run.x, run.y, run.z) - 1) < 1e-12);
});
