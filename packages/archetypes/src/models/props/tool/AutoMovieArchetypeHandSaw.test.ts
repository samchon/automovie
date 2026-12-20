import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeHandSaw } from "./AutoMovieArchetypeHandSaw";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

function saw(seed: number) {
  const built = requireArchetypeFixture(AutoMovieArchetypeHandSaw.create({}, seed));
  const { length, blade, mass } = built.dimensions;
  assert.ok(length !== undefined && blade !== undefined && mass !== undefined, `${seed}`);
  return { built, length, blade, mass };
}

describe("AutoMovieArchetypeHandSaw", (): void => {
  test("runs the blade from the heel to the drawn length at the stated mass", (): void => {
    for (const seed of [0, 1, 2]) {
      const { built, length, blade, mass } = saw(seed);
      const run = archetypeExtent(built, "y", ["blade"]);
      assert.ok(Math.abs(run.high - length) <= 1e-12 && Math.abs(run.size - blade) <= 1e-12, `${seed} blade`);
      assert.ok(Math.abs(built.body.mass - mass) <= 1e-12, `${seed} mass`);
    }
  });

  test("sets the grip across the heel's middle, square to the line to the tooth line's middle", (): void => {
    for (const seed of [0, 1, 2]) {
      const { built, length, blade } = saw(seed);
      const grip = built.affordance("grip");
      const face = built.affordance("face");
      near(grip.frame.translation, { x: 0, y: (length - blade) / 2, z: 0 }, `${seed} grip`);
      const along: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 1, y: 0, z: 0 });
      const hang: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(face.frame.translation, grip.frame.translation);
      assert.ok(Math.abs(AutoMovieGeometryVector3.dot(along, hang)) <= 1e-12, `${seed} square to the hang`);
      near(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 }, `${seed} taken from the side`);
      assert.equal(grip.grip, "power");
    }
  });

  test("cuts with the tooth line along +Z at the blade's middle over its length", (): void => {
    for (const seed of [0, 1, 2]) {
      const { built, length, blade } = saw(seed);
      const face = built.affordance("face");
      const edge: number = archetypeExtent(built, "z", ["blade"]).high;
      near(face.frame.translation, { x: 0, y: length - blade / 2, z: edge }, `${seed} tooth line`);
      near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, `${seed} facing +Z`);
      assert.ok(face.length !== undefined && Math.abs(face.length - blade) <= 1e-12, `${seed} the blade's length`);
    }
  });
});
