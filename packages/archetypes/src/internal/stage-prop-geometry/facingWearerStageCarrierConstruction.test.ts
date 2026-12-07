import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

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
