import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeMop } from "./AutoMovieArchetypeMop";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeMop", (): void => {
  test("stands the pad on the ground, wiping with its underside, and the shaft up to the drawn length", (): void => {
    for (const seed of [0, 1, 2]) {
      const mop = requireArchetypeFixture(AutoMovieArchetypeMop.create({}, seed));
      const { length, mass } = mop.dimensions;
      assert.ok(length !== undefined && mass !== undefined, `${seed}`);
      assert.ok(Math.abs(archetypeExtent(mop, "y", ["head"]).low) <= 1e-12, `${seed} pad on the ground`);
      assert.ok(Math.abs(archetypeExtent(mop, "y").high - length) <= 1e-12, `${seed} length`);
      assert.ok(Math.abs(mop.body.mass - mass) <= 1e-12, `${seed} mass`);
      const face = mop.affordance("face");
      near(face.frame.translation, { x: 0, y: 0, z: 0 }, `${seed} the face at the origin`);
      near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: -1, z: 0 }, `${seed} facing down`);
    }
  });

  test("takes the two hands on the shaft's axis above the pad, the upper above the lower, round the shaft", (): void => {
    for (const seed of [0, 1, 2]) {
      const mop = requireArchetypeFixture(AutoMovieArchetypeMop.create({}, seed));
      const diameter: number | undefined = mop.dimensions.shaftDiameter;
      assert.ok(diameter !== undefined, `${seed}`);
      const pad: number = archetypeExtent(mop, "y", ["head"]).high;
      const shaft = mop.affordance("shaft");
      assert.equal(shaft.grip, "two-hand");
      assert.ok(shaft.aperture !== undefined && Math.abs(shaft.aperture - diameter) <= 1e-12, `${seed} shaft aperture`);
      const heights: number[] = (["lowerGrip", "upperGrip"] as const).map((id): number => {
        const grip = mop.affordance(id);
        assert.equal(grip.grip, "power", id);
        assert.ok(grip.aperture !== undefined && Math.abs(grip.aperture - diameter) <= 1e-12, `${seed} ${id} aperture`);
        assert.ok(Math.hypot(grip.frame.translation.x, grip.frame.translation.z) <= 1e-12, `${seed} ${id} on the axis`);
        assert.ok(grip.frame.translation.y > pad, `${seed} ${id} above the pad`);
        near(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: -1 }, `${seed} ${id} toward -Z`);
        return grip.frame.translation.y;
      });
      assert.ok(heights[1]! > heights[0]!, `${seed} the upper hand above the lower`);
    }
  });
});
