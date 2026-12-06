import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createWallArchetype } from "./createWallArchetype";

test("puts the front surface halfway up, half a thickness out and facing +Z", (): void => {
  for (const [height, length, thickness] of [
    [0.8, 2, 0.3],
    [1, 2, 0.3],
  ] satisfies [number, number, number][]) {
    const face = createWallArchetype({ kind: "low", height, length, thickness }).affordance("face");
    assert.equal(face.kind, "surface");
    assert.equal(face.width, length);
    assert.equal(face.depth, height);
    assert.deepEqual(face.frame.translation, { x: 0, y: height / 2, z: thickness / 2 });
    const normal = AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(Math.hypot(normal.x, normal.y, normal.z - 1) <= 1e-12);
  }
});
