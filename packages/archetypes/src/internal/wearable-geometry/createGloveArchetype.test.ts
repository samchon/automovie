import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { UP } from "../world-axes/UP";
import { GLOVE_THICKNESS } from "./GLOVE_THICKNESS";
import { createGloveArchetype } from "./createGloveArchetype";

describe("createGloveArchetype", (): void => {
  for (const kind of ["fielder", "catcher"] satisfies ("fielder" | "catcher")[])
    test(`lays the ${kind}'s glove flat with the hand in at its heel and the pocket on top`, (): void => {
      const model: ReturnType<typeof createGloveArchetype> = createGloveArchetype({ kind }, 21);
      const { width, length, mass }: typeof model.dimensions = model.dimensions;
      assert.ok(
        width !== undefined && length !== undefined && mass !== undefined,
        "every drawn dimension",
      );
      const thick: number = GLOVE_THICKNESS[kind];
      assert.ok(nclose(model.properties.mass, mass));
      assert.ok(nclose(archetypeExtent(model, "x").size, width));
      assert.ok(nclose(archetypeExtent(model, "z").size, length));
      assert.ok(nclose(archetypeExtent(model, "y").low, 0));
      assert.ok(nclose(archetypeExtent(model, "y").high, thick));

      const hand: IAutoMovieAffordance = model.affordance("hand");
      assert.ok(vclose(hand.frame.translation, { x: 0, y: thick / 2, z: -length / 2 }));
      assert.ok(
        vclose(AutoMovieEngineQuaternion.rotateVector(hand.frame.rotation, UP), {
          x: 0,
          y: 0,
          z: -1,
        }),
      );
      const pocket: IAutoMovieAffordance = model.affordance("pocket");
      assert.equal(pocket.kind, "surface");
      assert.ok(vclose(pocket.frame.translation, { x: 0, y: thick, z: 0 }));
    });
});
