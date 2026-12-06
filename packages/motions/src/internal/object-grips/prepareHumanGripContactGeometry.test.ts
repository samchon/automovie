import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanGripContactGeometry } from "./prepareHumanGripContactGeometry";

test("places the socket where the offset maps it onto the prop's origin", () => {
  const s: number = Math.SQRT1_2;
  const offset = { position: { x: 0.1, y: -0.2, z: 0.05 }, rotation: { x: 0, y: s, z: 0, w: s } };
  const { point, rotation } = prepareHumanGripContactGeometry(offset);
  // Round trip: the offset applied to the socket point lands on the origin.
  const back = AutoMovieEngineVector3.add(
    offset.position,
    AutoMovieEngineQuaternion.rotateVector(offset.rotation, point),
  );
  assert.ok(Math.abs(back.x) < 1e-15 && Math.abs(back.y) < 1e-15 && Math.abs(back.z) < 1e-15);
  assert.deepEqual(rotation, offset.rotation);
  assert.notEqual(rotation, offset.rotation);
});
