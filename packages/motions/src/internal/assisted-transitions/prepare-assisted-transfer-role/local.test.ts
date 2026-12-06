import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { local } from "./local";

test("reads a point in the frame's floor plane, dropping its height", () => {
  const frame = { position: { x: 1, y: 0.45, z: 0 }, rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) };
  assert.ok(vclose(local(frame, { x: 2, y: 1.2, z: 0 }), { x: 0, y: 0, z: 1 }, 1e-12));
});
