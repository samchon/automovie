import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareCarried } from "./prepareCarried";

test("carries the point's offset from the origin frame to the new frame, turned", () => {
  const identity = AutoMovieEngineQuaternion.identity();
  const carried = prepareCarried({ x: 1, y: 1, z: 0 }, { position: { x: 0, y: 1, z: 0 }, rotation: identity } as never);
  assert.ok(vclose(carried({ position: { x: 2, y: 0, z: 0 }, rotation: identity } as never, identity), { x: 3, y: 0, z: 0 }, 1e-15));
  const quarter = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  assert.ok(vclose(carried({ position: { x: 0, y: 0, z: 0 }, rotation: quarter } as never, quarter), { x: 0, y: 0, z: -1 }, 1e-12));
});
