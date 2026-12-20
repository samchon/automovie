import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeScrewdriver } from "./AutoMovieArchetypeScrewdriver";

/** Klein Tools 603-4: 8.25 in overall, a 4 in shank and 4 oz (kleintools.com). */
const LENGTH: number = 8.25 * AutoMovieArchetypeUnits.INCH;
const SHANK: number = 4 * AutoMovieArchetypeUnits.INCH;
const MASS: number = 4 * AutoMovieArchetypeUnits.OUNCE;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeScrewdriver", (): void => {
  test("builds Klein's 603-4 unseeded, the shank from the handle's top to the overall length", (): void => {
    const screwdriver = requireArchetypeFixture(AutoMovieArchetypeScrewdriver.create());
    const shank = archetypeExtent(screwdriver, "y", ["shank"]);
    assert.ok(Math.abs(shank.high - LENGTH) <= 1e-12, "the tip");
    assert.ok(Math.abs(shank.low - (LENGTH - SHANK)) <= 1e-12, "the shank's root");
    const handle = archetypeExtent(screwdriver, "y", ["handle"]);
    assert.ok(Math.abs(handle.low) <= 1e-12 && Math.abs(handle.high - (LENGTH - SHANK)) <= 1e-12, "the handle from Y zero to the shank");
    assert.ok(Math.abs(screwdriver.body.mass - MASS) <= 1e-12, "Klein's weight");
  });

  test("points the working face out of the tip and wraps a power grip round the handle", (): void => {
    const screwdriver = requireArchetypeFixture(AutoMovieArchetypeScrewdriver.create());
    const face = screwdriver.affordance("face");
    near(face.frame.translation, { x: 0, y: LENGTH, z: 0 }, "the tip");
    near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 1, z: 0 }, "out along +Y");
    assert.equal(face.direction, "along");
    const grip = screwdriver.affordance("grip");
    const diameter: number | undefined = screwdriver.dimensions.gripDiameter;
    assert.equal(grip.grip, "power");
    assert.ok(diameter !== undefined && grip.aperture !== undefined && Math.abs(grip.aperture - diameter) <= 1e-12, "round the handle");
    assert.ok(Math.abs(archetypeExtent(screwdriver, "x", ["handle"]).size - diameter) <= 1e-12, "the handle's diameter");
    near(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: -1 }, "the grip faces -Z");
  });
});
