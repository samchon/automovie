import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { UP } from "../world-axes/UP";
import { CANE_HANDLE } from "./CANE_HANDLE";
import { caneMobilityAidConstruction } from "./caneMobilityAidConstruction";

describe("caneMobilityAidConstruction", (): void => {
  test("tops the shaft with a forward crook at the drawn height", (): void => {
    const model: ReturnType<typeof caneMobilityAidConstruction> = caneMobilityAidConstruction(
      {},
      3,
    );
    const { height, diameter, mass }: typeof model.dimensions = model.dimensions;
    assert.ok(
      height !== undefined && diameter !== undefined && mass !== undefined,
      "every drawn dimension",
    );
    const r: number = diameter / 2;
    assert.ok(nclose(model.properties.mass, mass));
    assert.ok(nclose(archetypeExtent(model, "y").low, 0));
    assert.ok(nclose(archetypeExtent(model, "y").high, height));
    assert.ok(nclose(archetypeExtent(model, "z", ["handle"]).low, -r));
    assert.ok(nclose(archetypeExtent(model, "z", ["handle"]).high, CANE_HANDLE));
    assert.ok(nclose(archetypeExtent(model, "x").size, diameter));

    const grip: IAutoMovieAffordance = model.affordance("grip");
    assert.equal(grip.kind, "handle");
    assert.ok(
      vclose(grip.frame.translation, { x: 0, y: height - r, z: (CANE_HANDLE - r) / 2 }),
      "the grip at the crook's middle",
    );
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(grip.frame.rotation, UP), UP));
    assert.ok(vclose(model.affordance("tip").frame.translation, { x: 0, y: 0, z: 0 }));
  });
});
