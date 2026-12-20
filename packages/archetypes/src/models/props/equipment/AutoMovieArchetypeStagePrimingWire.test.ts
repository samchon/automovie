import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeStagePrimingWire } from "./AutoMovieArchetypeStagePrimingWire";

/**
 * The 1862 Ordnance Manual, p. 134: iron wire 0.175 in through, a 2 in ring, a
 * field gun's 8 in stem, a garrison gun's 14 in stem weighing 0.08 lb.
 */
const INCH: number = AutoMovieArchetypeUnits.INCH;
const WIRE: number = 0.175 * INCH;
const RING: number = 2 * INCH;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeStagePrimingWire", (): void => {
  test("weighs the garrison wire's 0.08 lb scaled by the length of wire in the field wire's ring and stem", (): void => {
    // The ring's centreline is a circle of the ring's diameter less one wire.
    const length = (stem: number): number => stem + Math.PI * (RING - WIRE);
    const mass: number = (0.08 * AutoMovieArchetypeUnits.POUND * length(8 * INCH)) / length(14 * INCH);
    const wire = requireArchetypeFixture(AutoMovieArchetypeStagePrimingWire.create({}, 1));
    assert.ok(Math.abs(wire.body.mass - mass) <= 1e-15, `${wire.body.mass} is not ${mass}`);
  });

  test("runs the stem from the ring's top to the 10 in point, both of the iron wire", (): void => {
    const wire = requireArchetypeFixture(AutoMovieArchetypeStagePrimingWire.create({}, 1));
    const ring = archetypeExtent(wire, "y", ["ring"]);
    const stem = archetypeExtent(wire, "y", ["stem"]);
    assert.ok(Math.abs(stem.low - ring.high) <= 1e-12, "the stem from the ring's top");
    assert.ok(Math.abs(stem.size - 8 * INCH) <= 1e-12, "the field gun's 8 in stem");
    assert.ok(Math.abs(archetypeExtent(wire, "x", ["ring"]).size - WIRE) <= 1e-12, "the ring's wire");
    assert.equal(wire.surface("ring"), "steel");
    assert.equal(wire.surface("stem"), "steel");
  });

  test("pinches the ring at its middle in a precision grip and points the face out of the stem's tip", (): void => {
    const wire = requireArchetypeFixture(AutoMovieArchetypeStagePrimingWire.create({}, 1));
    const grip = wire.affordance("grip");
    assert.equal(grip.grip, "precision");
    near(grip.frame.translation, { x: 0, y: RING / 2, z: 0 }, "the ring's middle");
    near(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 }, "taken from the side");
    assert.ok(grip.length !== undefined && Math.abs(grip.length - RING) <= 1e-12, "across the ring");
    const face = wire.affordance("face");
    near(face.frame.translation, { x: 0, y: 10 * INCH, z: 0 }, "the point");
    assert.equal(face.direction, "along");
  });
});
