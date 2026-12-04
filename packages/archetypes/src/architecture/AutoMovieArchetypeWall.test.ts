import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeWall } from "./AutoMovieArchetypeWall";

test("places the finite front surface halfway up and half a thickness out", (): void => {
  const face = AutoMovieArchetypeWall.create({
    kind: "low",
    height: 0.8,
    length: 2,
    thickness: 0.3,
  }).affordance("face");
  assert.equal(face.kind, "surface");
  assert.equal(face.width, 2);
  assert.equal(face.depth, 0.8);
  assert.deepEqual(face.frame.translation, { x: 0, y: 0.4, z: 0.15 });
  const direction = AutoMovieEngineQuaternion.rotateVector(
    face.frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  assert(Math.hypot(direction.x, direction.y, direction.z - 1) < 1e-12);
});
