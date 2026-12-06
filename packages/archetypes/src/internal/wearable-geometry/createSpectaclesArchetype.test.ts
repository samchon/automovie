import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { UP } from "../world-axes/UP";
import { WORN_PROP_DRAW_THIN } from "./WORN_PROP_DRAW_THIN";
import { createSpectaclesArchetype } from "./createSpectaclesArchetype";

describe("createSpectaclesArchetype", (): void => {
  test("stands the front on its lenses with both temples back to the drawn depth", (): void => {
    const model: ReturnType<typeof createSpectaclesArchetype> = createSpectaclesArchetype(
      {},
      29,
    );
    const { width, depth, height, mass }: typeof model.dimensions = model.dimensions;
    assert.ok(
      width !== undefined && depth !== undefined && height !== undefined && mass !== undefined,
      "every drawn dimension",
    );
    assert.ok(nclose(model.properties.mass, mass));
    assert.ok(nclose(archetypeExtent(model, "x").size, width));
    assert.ok(nclose(archetypeExtent(model, "y").low, 0));
    assert.ok(nclose(archetypeExtent(model, "y").high, height));
    assert.ok(nclose(archetypeExtent(model, "z").low, -depth));
    for (const temple of ["leftTemple", "rightTemple"] satisfies ("leftTemple" | "rightTemple")[])
      assert.ok(
        nclose(archetypeExtent(model, "y", [temple]).low, height * 0.7 - WORN_PROP_DRAW_THIN / 2),
        temple,
      );
    assert.ok(
      nclose(
        archetypeExtent(model, "x", ["leftTemple"]).high,
        archetypeExtent(model, "x", ["front"]).high,
      ),
      "the temples hinge at the front's ends",
    );

    const wear: IAutoMovieAffordance = model.affordance("wear");
    assert.ok(
      vclose(wear.frame.translation, { x: 0, y: height * 0.4, z: -WORN_PROP_DRAW_THIN / 2 }),
    );
    assert.ok(
      vclose(AutoMovieEngineQuaternion.rotateVector(wear.frame.rotation, UP), {
        x: 0,
        y: 0,
        z: -1,
      }),
    );
  });
});
