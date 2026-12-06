import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vaseVesselConstruction } from "./vaseVesselConstruction";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

test("wraps a power grip round the vase's middle, as wide as the vase", (): void => {
  for (const seed of [0, 1, 2]) {
    const vase = vaseVesselConstruction({}, seed);
    const diameter: number = archetypeExtent(vase, "x", ["wallFront"]).size;
    const body: IAutoMovieAffordance = vase.affordance("body");
    // The read vase stands 30 cm.
    near(body.frame.translation, { x: 0, y: 0.15, z: 0 });
    near(AutoMovieEngineQuaternion.rotateVector(body.frame.rotation, { x: 0, y: 1, z: 0 }), { x: -1, y: 0, z: 0 });
    assert.ok(Math.abs((body.aperture ?? NaN) - diameter) <= 1e-12, `${body.aperture} ${diameter}`);
    assert.equal(body.grip, "power");
  }
});
