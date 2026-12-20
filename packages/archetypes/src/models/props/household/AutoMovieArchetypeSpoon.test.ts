import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeSpoon } from "./AutoMovieArchetypeSpoon";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeSpoon", (): void => {
  test("ends the bowl's outer rim at the drawn length, the handle from the origin up to the bowl", (): void => {
    for (const seed of [0, 1, 2, 3]) {
      const spoon = requireArchetypeFixture(AutoMovieArchetypeSpoon.create({}, seed));
      const { length, gripDiameter, mass } = spoon.dimensions;
      assert.ok(length !== undefined && gripDiameter !== undefined && mass !== undefined, `${seed}`);
      assert.ok(Math.abs(archetypeExtent(spoon, "y").high - length) <= 1e-12, `${seed} length`);
      const handle = archetypeExtent(spoon, "y", ["handle"]);
      assert.ok(Math.abs(handle.low) <= 1e-12, `${seed} the butt at the origin`);
      assert.ok(Math.abs(handle.high - archetypeExtent(spoon, "y", ["bowl"]).low) <= 1e-12, `${seed} up to the bowl`);
      assert.ok(Math.abs(archetypeExtent(spoon, "x", ["handle"]).size - gripDiameter) <= 1e-12, `${seed} grip diameter`);
      assert.ok(Math.abs(spoon.body.mass - mass) <= 1e-12, `${seed} mass`);
    }
  });

  test("faces the bowl's hollow toward +Z over the bowl's middle and holds the handle in a precision grip", (): void => {
    for (const seed of [0, 1, 2]) {
      const spoon = requireArchetypeFixture(AutoMovieArchetypeSpoon.create({}, seed));
      const bowl = archetypeExtent(spoon, "y", ["bowl"]);
      const face = spoon.affordance("face");
      assert.ok(Math.abs(face.frame.translation.y - (bowl.low + bowl.high) / 2) <= 1e-12, `${seed} over the bowl's middle`);
      assert.ok(Math.abs(face.frame.translation.z - archetypeExtent(spoon, "z", ["bowl"]).high) <= 1e-12, `${seed} on the bowl's top`);
      near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, `${seed} toward +Z`);
      assert.equal(face.direction, "normal");
      assert.equal(spoon.affordance("grip").grip, "precision");
    }
  });
});
