import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { UP } from "../world-axes/UP";
import { HOLSTER_THROAT } from "./HOLSTER_THROAT";
import { HOLSTER_THROAT_LIP } from "./HOLSTER_THROAT_LIP";
import { createStageBladeCarrierArchetype } from "./createStageBladeCarrierArchetype";

describe("createStageBladeCarrierArchetype", (): void => {
  for (const kind of ["scabbard", "sheath"] satisfies ("scabbard" | "sheath")[])
    test(`closes a ${kind}'s body under a lipped throat at its drawn length`, (): void => {
      const model: ReturnType<typeof createStageBladeCarrierArchetype> =
        createStageBladeCarrierArchetype({ kind }, 7);
      const { length, width, thickness, mass }: typeof model.dimensions =
        model.dimensions;
      assert.ok(
        length !== undefined &&
          width !== undefined &&
          thickness !== undefined &&
          mass !== undefined,
        "every drawn dimension",
      );
      assert.ok(nclose(model.properties.mass, mass));
      assert.ok(nclose(archetypeExtent(model, "y").low, 0));
      assert.ok(nclose(archetypeExtent(model, "y").high, length));
      assert.ok(nclose(archetypeExtent(model, "y", ["body"]).high, length - HOLSTER_THROAT));
      const thick: number = thickness + HOLSTER_THROAT_LIP;
      assert.ok(nclose(archetypeExtent(model, "x").size, thick));
      assert.ok(nclose(archetypeExtent(model, "x", ["body"]).size, thickness));
      assert.ok(nclose(archetypeExtent(model, "z").size, width + HOLSTER_THROAT_LIP));

      const mouth: IAutoMovieAffordance = model.affordance("mouth");
      assert.equal(mouth.kind, "socket");
      assert.ok(vclose(mouth.frame.translation, { x: 0, y: length, z: 0 }));
      const belt: IAutoMovieAffordance = model.affordance("belt");
      assert.equal(belt.kind, "hook");
      assert.ok(
        vclose(belt.frame.translation, {
          x: -thick / 2,
          y: length - HOLSTER_THROAT / 2,
          z: 0,
        }),
      );
      const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        belt.frame.rotation,
        UP,
      );
      assert.ok(vclose(out, { x: -1, y: 0, z: 0 }), "the hook faces the wearer");
    });
});
