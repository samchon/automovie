import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { VESSEL_WALL } from "./VESSEL_WALL";
import { dishGripVesselConstruction } from "./dishGripVesselConstruction";
import { drawVesselConstruction } from "./drawVesselConstruction";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

test("holds a dish by its floor from below, its fingers spanning the wall", (): void => {
  for (const grip of ["two-hand", "precision"] satisfies ("two-hand" | "precision")[]) {
    const { builder, d } = drawVesselConstruction<"body">("bowl", {}, 1);
    dishGripVesselConstruction(builder, grip);
    const body: IAutoMovieAffordance = builder.build(d.mass).affordance("body");
    near(body.frame.translation, { x: 0, y: VESSEL_WALL / 2, z: 0 });
    near(AutoMovieEngineQuaternion.rotateVector(body.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: -1, z: 0 });
    near(AutoMovieEngineQuaternion.rotateVector(body.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 1, y: 0, z: 0 });
    assert.equal(body.grip, grip);
    assert.equal(body.aperture, VESSEL_WALL);
    assert.equal(body.symmetry, "round");
  }
});
