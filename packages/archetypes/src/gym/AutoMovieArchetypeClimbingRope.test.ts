import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeClimbingRope } from "./AutoMovieArchetypeClimbingRope";

test("places the stock rope's finite bar on the vertical rope axis", (): void => {
  const rope = AutoMovieArchetypeClimbingRope.create({ anchor: 6, length: 4 });
  const line = rope.affordance("line");

  assert.equal(line.kind, "bar");
  assert.equal(line.length, 4);
  assert.deepEqual(line.frame.translation, { x: 0, y: 4, z: 0 });
  const direction = AutoMovieEngineQuaternion.rotateVector(
    line.frame.rotation,
    { x: 1, y: 0, z: 0 },
  );
  assert(Math.hypot(direction.x, direction.y - 1, direction.z) < 1e-12);
});
