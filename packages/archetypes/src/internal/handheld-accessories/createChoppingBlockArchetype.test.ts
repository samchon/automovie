import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { createChoppingBlockArchetype } from "./createChoppingBlockArchetype";

describe("createChoppingBlockArchetype", (): void => {
  test("stands a round on the floor with its top surface covering the cut face", (): void => {
    for (const seed of [0, 1, 2]) {
      const block = createChoppingBlockArchetype({}, seed);
      const y = archetypeExtent(block, "y");
      const x = archetypeExtent(block, "x");
      assert.ok(Math.abs(y.low) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(block, "z").size - x.size) <= 1e-12, "round");
      const top = block.affordance("top");
      assert.ok(Math.abs(top.frame.translation.y - y.high) <= 1e-12);
      assert.ok(Math.abs((top.width ?? 0) - x.size) <= 1e-12);
    }
  });

  test("keeps an in-band radius and refuses one outside 0.2 to 0.28 m", (): void => {
    assert.ok(Math.abs(archetypeExtent(createChoppingBlockArchetype({ radius: 0.25 }, 3), "x").size - 0.5) <= 1e-12);
    assert.throws(
      (): unknown => createChoppingBlockArchetype({ radius: 0.3 }, 3),
      (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.axis === "radius",
    );
  });
});
