import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeShovel } from "./AutoMovieArchetypeShovel";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeShovel", (): void => {
  test("stands the blade on the ground and tops the drawn length with the D grip", (): void => {
    for (const seed of [0, 1, 2]) {
      const shovel = requireArchetypeFixture(AutoMovieArchetypeShovel.create({}, seed));
      const { length, mass } = shovel.dimensions;
      assert.ok(length !== undefined && mass !== undefined, `${seed}`);
      const blade = archetypeExtent(shovel, "y", ["head"]);
      assert.ok(Math.abs(blade.low) <= 1e-12, `${seed} blade on the ground`);
      const face = shovel.affordance("face");
      assert.ok(face.width !== undefined && Math.abs(face.width - archetypeExtent(shovel, "x", ["head"]).size) <= 1e-12, `${seed} the edge across the blade`);
      assert.ok(Math.abs(archetypeExtent(shovel, "y").high - length) <= 1e-12, `${seed} length`);
      assert.ok(Math.abs(archetypeExtent(shovel, "y", ["grip"]).high - length) <= 1e-12, `${seed} the D grip on top`);
      assert.ok(Math.abs(shovel.body.mass - mass) <= 1e-12, `${seed} mass`);
      near(face.frame.translation, { x: 0, y: 0, z: 0 }, `${seed} the edge at the origin`);
      near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: -1, z: 0 }, `${seed} cutting down`);
    }
  });

  test("holds the shaft in two hands from the blade's top to the yoke and the D grip's whole bar from above", (): void => {
    for (const seed of [0, 1, 2]) {
      const shovel = requireArchetypeFixture(AutoMovieArchetypeShovel.create({}, seed));
      const diameter: number | undefined = shovel.dimensions.shaftDiameter;
      assert.ok(diameter !== undefined, `${seed}`);
      const shaft = shovel.affordance("shaft");
      const run = archetypeExtent(shovel, "y", ["shaft"]);
      assert.equal(shaft.grip, "two-hand");
      assert.ok(Math.abs(run.low - archetypeExtent(shovel, "y", ["head"]).high) <= 1e-12, `${seed} from the blade's top`);
      assert.ok(Math.abs(run.high - archetypeExtent(shovel, "y", ["yoke"]).low) <= 1e-12, `${seed} to the yoke`);
      assert.ok(shaft.aperture !== undefined && Math.abs(shaft.aperture - diameter) <= 1e-12, `${seed} round the shaft`);
      const grip = shovel.affordance("grip");
      const bar = archetypeExtent(shovel, "y", ["grip"]);
      assert.equal(grip.grip, "power");
      near(grip.frame.translation, { x: 0, y: (bar.low + bar.high) / 2, z: 0 }, `${seed} on the bar's axis`);
      assert.ok(grip.length !== undefined && Math.abs(grip.length - archetypeExtent(shovel, "x", ["grip"]).size) <= 1e-12, `${seed} the bar's whole run along X`);
    }
  });
});
