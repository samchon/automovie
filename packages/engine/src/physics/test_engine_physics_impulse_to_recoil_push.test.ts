import { AutoMovieEnginePhysics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { throwsError } from "../../../../test/src/features/internal/predicates";

export function test_engine_physics_impulse_to_recoil_push(): void {
  assert.deepEqual(
    AutoMovieEnginePhysics.impulseToRecoilPush({ x: 3, y: 4, z: 0 }, 2),
    {
    flexion: 10,
},
    "push",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.impulseToRecoilPush({ x: 3, y: 4, z: 0 }, 0),
    { flexion: 0 },
    "no gain",
  );
  assert.ok(
    throwsError(() => AutoMovieEnginePhysics.impulseToRecoilPush({ x: 1, y: 0, z: 0 }, -1)),
    "negative gain",
  );
  assert.ok(
    throwsError(() => AutoMovieEnginePhysics.impulseToRecoilPush({ x: 1, y: 0, z: 0 }, -1), ["gain must be >= 0"]),
    "negative gain message",
  );
}
