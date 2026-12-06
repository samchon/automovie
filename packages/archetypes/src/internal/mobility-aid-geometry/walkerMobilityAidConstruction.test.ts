import type { IAutoMovieAffordance } from "@automovie/interface";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkerMobilityAidConstruction } from "./walkerMobilityAidConstruction";

describe("walkerMobilityAidConstruction", (): void => {
  test("frames four legs inside the drawn footprint with both grips at the handle height", (): void => {
    const model: ReturnType<typeof walkerMobilityAidConstruction> =
      walkerMobilityAidConstruction({ model: "adult" }, 9);
    const { width, depth, height, diameter, mass }: typeof model.dimensions = model.dimensions;
    assert.ok(
      width !== undefined &&
        depth !== undefined &&
        height !== undefined &&
        diameter !== undefined &&
        mass !== undefined,
      "every drawn dimension",
    );
    const r: number = diameter / 2;
    assert.ok(nclose(model.properties.mass, mass));
    assert.ok(nclose(archetypeExtent(model, "x").size, width));
    assert.ok(nclose(archetypeExtent(model, "z").size, depth));
    assert.ok(nclose(archetypeExtent(model, "y").low, 0));
    assert.ok(nclose(archetypeExtent(model, "y").high, height));
    // The back stays open for the user to step in.
    assert.ok(archetypeExtent(model, "z", ["front"]).low > 0);

    const x: number = width / 2 - r;
    for (const [id, sx] of [
      ["leftGrip", 1],
      ["rightGrip", -1],
    ] satisfies ["leftGrip" | "rightGrip", number][]) {
      const grip: IAutoMovieAffordance = model.affordance(id);
      assert.equal(grip.kind, "handle");
      assert.ok(vclose(grip.frame.translation, { x: sx * x, y: height - r, z: 0 }), id);
    }
  });
});
