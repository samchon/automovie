import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypePen } from "./AutoMovieArchetypePen";

describe("AutoMovieArchetypePen", (): void => {
  test("writes at the barrel's +Z end and is pinched on the barrel's front half across it", (): void => {
    for (const seed of [0, 1, 2]) {
      const pen = requireArchetypeFixture(AutoMovieArchetypePen.create({}, seed));
      const z = archetypeExtent(pen, "z");
      const face = pen.affordance("face");
      assert.ok(Math.abs(face.frame.translation.z - z.high) <= 1e-12, `${seed} at the tip`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12, `${seed} toward +Z`);
      const grip = pen.affordance("grip");
      assert.ok(grip.frame.translation.z < z.high && grip.frame.translation.z > (z.low + z.high) / 2, `${seed} behind the tip on the front half`);
      assert.ok(Math.abs((grip.aperture ?? 0) - archetypeExtent(pen, "x").size) <= 1e-12, `${seed} across the barrel`);
    }
  });

  test("lies on Y zero at the BIC Cristal's 144.5 to 149 mm without and with its cap", (): void => {
    for (let seed: number = 0; seed < 10; ++seed) {
      const pen = requireArchetypeFixture(AutoMovieArchetypePen.create({}, seed));
      const length: number = archetypeExtent(pen, "z").size;
      assert.ok(length >= 0.1445 - 1e-12 && length <= 0.149 + 1e-12, `${seed} length ${length}`);
      assert.ok(Math.abs(archetypeExtent(pen, "y").low) <= 1e-12, `${seed} on Y zero`);
    }
  });
});
