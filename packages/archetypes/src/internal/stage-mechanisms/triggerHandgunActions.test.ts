import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeHandgun } from "../../weapons/AutoMovieArchetypeHandgun";
import { HANDGUN_UNITS } from "./HANDGUN_UNITS";
import { triggerHandgunActions } from "./triggerHandgunActions";

test("puts the trigger's face at the read reach from the backstrap, 20 mm under the grip's top", (): void => {
  // GLOCK's 70 mm trigger distance; Gun Tests' 2.8 in trigger span on the Single Action Army.
  for (const [reach, grip] of [[0.07, 0.1], [2.8 * 0.0254, 0.12]]) {
    const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeHandgun.Affordance, AutoMovieArchetypeHandgun.Dimension> =
      new AutoMovieArchetypeBuilder({
        name: "trigger",
        material: "composite",
        draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHandgun.Dimension>("handgun", HANDGUN_UNITS, undefined),
      });
    triggerHandgunActions(builder, { triggerReach: reach }, grip);
    const trigger = builder.build(1).parts.find((part): boolean => part.id === "trigger");
    if (trigger?.geometry.type !== "primitive" || trigger.geometry.shape.type !== "box" || trigger.transform === null) assert.fail(`${reach}`);
    assert.ok(Math.abs(trigger.transform.translation.z + trigger.geometry.shape.depth / 2 - reach) <= 1e-15);
    assert.ok(Math.abs(trigger.transform.translation.y - (grip - 0.02)) <= 1e-15);
    assert.equal(trigger.transform.translation.x, 0);
  }
});
