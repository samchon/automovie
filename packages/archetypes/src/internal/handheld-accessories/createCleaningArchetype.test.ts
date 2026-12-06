import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createCleaningArchetype } from "./createCleaningArchetype";

describe("createCleaningArchetype", (): void => {
  test("wipes with the underside: the face points down over the whole pad", (): void => {
    for (const kind of ["cloth", "sponge"] satisfies ("cloth" | "sponge")[]) {
      const pad = createCleaningArchetype({ kind }, 4);
      const face = pad.affordance("face");
      assert.equal(face.frame.translation.y, archetypeExtent(pad, "y").low);
      assert.ok(Math.abs(AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).y + 1) <= 1e-12);
      assert.ok(Math.abs((face.width ?? 0) - archetypeExtent(pad, "x").size) <= 1e-12);
      assert.ok(Math.abs((face.depth ?? 0) - archetypeExtent(pad, "z").size) <= 1e-12);
    }
  });

  test("pinches a cloth and squeezes a sponge through its thickness at mid-height", (): void => {
    for (const [kind, grip] of [
      ["cloth", "precision"],
      ["sponge", "power"],
    ] satisfies ["cloth" | "sponge", "precision" | "power"][]) {
      const pad = createCleaningArchetype({ kind }, 1);
      const y = archetypeExtent(pad, "y");
      const hold = pad.affordance("grip");
      assert.equal(hold.grip, grip);
      assert.ok(Math.abs(hold.frame.translation.y - y.size / 2) <= 1e-12);
      assert.ok(Math.abs((hold.aperture ?? 0) - y.size) <= 1e-12);
    }
  });
});
