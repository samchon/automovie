import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareLocal } from "./prepareLocal";

test("reads a world point in the frame and back again", () => {
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  const origin = { x: 1, y: 0.5, z: -2 };
  const local = prepareLocal(AutoMovieEngineQuaternion.inverse(rotation), origin);
  const point = { x: 2, y: 1, z: -2 };
  assert.ok(vclose(local(origin), { x: 0, y: 0, z: 0 }, 1e-15));
  assert.ok(vclose(AutoMovieEngineVector3.add(origin, AutoMovieEngineQuaternion.rotateVector(rotation, local(point))), point, 1e-12));
  // A quarter turn about +Y takes local +Z to world +X.
  assert.ok(vclose(local(point), { x: 0, y: 0.5, z: 1 }, 1e-12));
});
