import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeLadle } from "./AutoMovieArchetypeLadle";

/** Rösle's hook ladle: 320 mm overall, a 9 cm bowl and 0.218 kg (roesle.com). */
const LENGTH: number = 0.32;
const BOWL: number = 0.09;
const MASS: number = 0.218;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeLadle", (): void => {
  test("builds Rösle's hook ladle unseeded, the bowl beyond the handle and its far side at the overall length", (): void => {
    const ladle = requireArchetypeFixture(AutoMovieArchetypeLadle.create());
    const bowl = archetypeExtent(ladle, "y", ["bowl"]);
    assert.ok(Math.abs(bowl.high - LENGTH) <= 1e-12, "the bowl's far side");
    assert.ok(Math.abs(bowl.low - (LENGTH - BOWL)) <= 1e-12, "the bowl's near side");
    assert.ok(Math.abs(archetypeExtent(ladle, "z", ["bowl"]).size - BOWL) <= 1e-12, "the bowl's diameter");
    assert.ok(Math.abs(archetypeExtent(ladle, "y", ["handle"]).high - (LENGTH - BOWL)) <= 1e-12, "the handle runs to the bowl");
    assert.ok(Math.abs(archetypeExtent(ladle, "y").low) <= 1e-12, "the handle's end at Y zero");
    assert.ok(Math.abs(ladle.body.mass - MASS) <= 1e-12, "Rösle's weight");
  });

  test("opens the bowl toward +Z at its rim and pinches the handle facing -Z", (): void => {
    const ladle = requireArchetypeFixture(AutoMovieArchetypeLadle.create());
    const face = ladle.affordance("face");
    near(face.frame.translation, { x: 0, y: LENGTH - BOWL / 2, z: BOWL / 2 }, "the bowl's top");
    near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, "opening along +Z");
    assert.equal(face.direction, "normal");
    const grip = ladle.affordance("grip");
    assert.equal(grip.grip, "precision");
    near(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: -1 }, "the grip faces -Z");
  });
});
