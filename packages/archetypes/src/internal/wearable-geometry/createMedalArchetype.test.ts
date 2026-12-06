import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { UP } from "../world-axes/UP";
import { createMedalArchetype } from "./createMedalArchetype";

describe("createMedalArchetype", (): void => {
  test("hangs the disc from the bottom of its ribbon and wears it on the disc's back", (): void => {
    const model: ReturnType<typeof createMedalArchetype> = createMedalArchetype({}, 19);
    const { ribbon, diameter, mass }: typeof model.dimensions = model.dimensions;
    assert.ok(
      ribbon !== undefined && diameter !== undefined && mass !== undefined,
      "every drawn dimension",
    );
    assert.ok(nclose(model.properties.mass, mass));
    assert.ok(nclose(archetypeExtent(model, "y", ["ribbon"]).high, 0));
    assert.ok(nclose(archetypeExtent(model, "y", ["ribbon"]).low, -ribbon));
    assert.ok(nclose(archetypeExtent(model, "y", ["disc"]).high, -ribbon));
    assert.ok(nclose(archetypeExtent(model, "y").low, -ribbon - diameter));
    assert.ok(nclose(archetypeExtent(model, "x", ["disc"]).size, diameter));

    const centre: number = -ribbon - diameter / 2;
    const wear: IAutoMovieAffordance = model.affordance("wear");
    assert.ok(vclose(wear.frame.translation, { x: 0, y: centre, z: -0.004 }));
    assert.ok(
      vclose(AutoMovieEngineQuaternion.rotateVector(wear.frame.rotation, UP), {
        x: 0,
        y: 0,
        z: -1,
      }),
    );
    const hold: IAutoMovieAffordance = model.affordance("hold");
    assert.ok(vclose(hold.frame.translation, { x: 0, y: 0.02 - ribbon, z: 0 }));
  });
});
