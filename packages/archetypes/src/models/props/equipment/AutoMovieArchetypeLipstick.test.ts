import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeLipstick } from "./AutoMovieArchetypeLipstick";

describe("AutoMovieArchetypeLipstick", (): void => {
  test("runs the bullet out of the case's far end, applied by its tip along +Z", (): void => {
    for (const seed of [0, 1, 2]) {
      const lipstick = requireArchetypeFixture(AutoMovieArchetypeLipstick.create({}, seed));
      const casing = archetypeExtent(lipstick, "z", ["case"]);
      const bullet = archetypeExtent(lipstick, "z", ["bullet"]);
      assert.ok(Math.abs(bullet.low - casing.high) <= 1e-12 && bullet.size < casing.size, `${seed} bullet out of the case's end`);
      assert.ok(archetypeExtent(lipstick, "x", ["bullet"]).size < archetypeExtent(lipstick, "x", ["case"]).size, `${seed} slimmer than its case`);
      const face = lipstick.affordance("face");
      assert.ok(Math.abs(face.frame.translation.z - bullet.high) <= 1e-12, `${seed} at the tip`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12, `${seed} along +Z`);
    }
  });

  test("pinches the case over its whole length", (): void => {
    const lipstick = requireArchetypeFixture(AutoMovieArchetypeLipstick.create({}, 7));
    const casing = archetypeExtent(lipstick, "z", ["case"]);
    const grip = lipstick.affordance("grip");
    assert.ok(Math.abs(grip.frame.translation.z - (casing.low + casing.high) / 2) <= 1e-12, "at the case's middle");
    assert.ok(Math.abs((grip.length ?? 0) - casing.size) <= 1e-12, "the whole case");
    assert.ok(Math.abs((grip.aperture ?? 0) - archetypeExtent(lipstick, "x", ["case"]).size) <= 1e-12, "across the case");
  });
});
