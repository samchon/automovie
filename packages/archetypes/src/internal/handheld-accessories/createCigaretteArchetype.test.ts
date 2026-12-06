import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createCigaretteArchetype } from "./createCigaretteArchetype";

describe("createCigaretteArchetype", (): void => {
  test("puts the mouth at the filter's end and the flame at the paper's, facing out along Z", (): void => {
    for (const seed of [0, 1, 2]) {
      const cigarette = createCigaretteArchetype({}, seed);
      const filter = archetypeExtent(cigarette, "z", ["filter"]);
      const paper = archetypeExtent(cigarette, "z", ["paper"]);
      assert.ok(Math.abs(filter.low) <= 1e-12 && Math.abs(paper.low - filter.high) <= 1e-12);
      const mouth = cigarette.affordance("mouth");
      const flame = cigarette.affordance("flame");
      assert.ok(Math.abs(mouth.frame.translation.z - filter.low) <= 1e-12);
      assert.ok(Math.abs(flame.frame.translation.z - paper.high) <= 1e-12);
      assert.ok(Math.abs(AutoMovieEngineQuaternion.rotateVector(mouth.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12);
      assert.ok(Math.abs(AutoMovieEngineQuaternion.rotateVector(flame.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12);
    }
  });

  test("pinches the paper 10 mm past the filter, across its diameter", (): void => {
    const cigarette = createCigaretteArchetype({ filter: 0.025 }, 4);
    const grip = cigarette.affordance("grip");
    assert.ok(Math.abs(grip.frame.translation.z - 0.035) <= 1e-12);
    assert.ok(Math.abs((grip.aperture ?? 0) - archetypeExtent(cigarette, "x").size) <= 1e-12);
  });
});
