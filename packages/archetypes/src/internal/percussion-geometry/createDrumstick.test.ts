import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDrumstick } from "./createDrumstick";

/** Vic Firth's American Classic 5A: 16 in long, 0.565 in across. */
const LENGTH: number = 16 * 0.0254;
const DIAMETER: number = 0.565 * 0.0254;

function near(actual: number | undefined, expected: number, tolerance: number, label: string): void {
  assert(actual !== undefined, `${label}: undefined`);
  assert(Math.abs(actual - expected) <= tolerance, `${label}: ${actual}, ${expected} expected`);
}

describe("createDrumstick", (): void => {
  test("runs the 5A's length from the butt at the origin to the bead's tip along +Y", (): void => {
    const stick = createDrumstick();
    near(archetypeExtent(stick, "y").low, 0, 1e-12, "butt");
    near(archetypeExtent(stick, "y").high, LENGTH, 1e-6, "tip");
    near(archetypeExtent(stick, "x", ["shaft"]).size, DIAMETER, 1e-6, "shaft diameter");
  });

  test("narrows the neck from the shoulder to the bead", (): void => {
    const stick = createDrumstick();
    near(archetypeExtent(stick, "y", ["neck"]).low, archetypeExtent(stick, "y", ["shaft"]).high, 1e-12, "neck from the shoulder");
    near(archetypeExtent(stick, "y", ["neck"]).high, archetypeExtent(stick, "y", ["bead"]).low + archetypeExtent(stick, "y", ["bead"]).size / 2, 1e-12, "neck to the bead's centre");
    assert(archetypeExtent(stick, "x", ["neck"]).size < DIAMETER, "the neck is thinner than the shaft");
  });

  test("strikes with the bead's +Z tangent and grips the shaft by the same offset, so grip to face runs along the stick", (): void => {
    const stick = createDrumstick({ id: "left" });
    assert.equal(stick.id, "left");
    const face = stick.affordance("face");
    const grip = stick.affordance("grip");
    near(face.frame.translation.z, archetypeExtent(stick, "z", ["bead"]).high, 1e-12, "face on the bead's +Z");
    near(grip.frame.translation.z, face.frame.translation.z, 1e-12, "grip offset like the face");
    near(grip.frame.translation.x, face.frame.translation.x, 1e-12, "grip in line with the face");
    near(AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, AutoMovieEngineVector3.create(0, 1, 0)).z, 1, 1e-12, "face toward +Z");
    assert(grip.frame.translation.y < archetypeExtent(stick, "y", ["shaft"]).high, "grip on the shaft");
    near(grip.aperture,DIAMETER, 1e-6, "grip aperture");
    near(stick.body.mass, 0.05, 1e-12, "mass");
  });
});
