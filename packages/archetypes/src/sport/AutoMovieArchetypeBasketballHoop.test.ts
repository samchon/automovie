import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeBasketballHoop } from "./AutoMovieArchetypeBasketballHoop";

test("records the inside radius of the circular scoring opening", (): void => {
  const opening = AutoMovieArchetypeBasketballHoop
    .create({ ring: 0.45 })
    .affordance("rimOpening");
  assert.equal(opening.kind, "circular-aperture");
  assert.equal(opening.radius, 0.225);
  assert.equal(opening.frame.translation.x, 0);
  const up = AutoMovieEngineQuaternion.rotateVector(
    opening.frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  assert(Math.hypot(up.x, up.y - 1, up.z) < 1e-12);
});
