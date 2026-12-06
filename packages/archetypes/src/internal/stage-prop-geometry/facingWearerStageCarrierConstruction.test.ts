import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { facingWearerStageCarrierConstruction } from "./facingWearerStageCarrierConstruction";

test("turns the site's +Y toward the wearer at -X with its line along +Z, at the given point", (): void => {
  for (const at of [{ x: 0, y: 0, z: 0 }, { x: 0.02, y: -0.1, z: 0.3 }]) {
    const frame = facingWearerStageCarrierConstruction(at);
    assert.deepEqual(frame.translation, at);
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }), { x: -1, y: 0, z: 0 }, 1e-12));
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(frame.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 0, z: 1 }, 1e-12));
    assert.deepEqual(frame.scale, { x: 1, y: 1, z: 1 });
  }
});
