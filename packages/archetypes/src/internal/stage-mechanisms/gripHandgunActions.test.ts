import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeHandgun } from "../../weapons/AutoMovieArchetypeHandgun";
import { gripHandgunActions } from "./gripHandgunActions";
import { HANDGUN_UNITS } from "./HANDGUN_UNITS";

function lay(
  d: Readonly<Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>>>,
  grip: number,
): AutoMovieArchetype<AutoMovieArchetypeHandgun.Affordance, AutoMovieArchetypeHandgun.Dimension> {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeHandgun.Affordance, AutoMovieArchetypeHandgun.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "grip",
      material: "composite",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHandgun.Dimension>("handgun", HANDGUN_UNITS, undefined),
    });
  builder.box("trigger", { x: 0.008, y: 0.02, z: 0.006 }, { x: 0, y: grip - 0.03, z: 0.06 });
  gripHandgunActions(builder, d, grip);
  return builder.build(1);
}

function axis(affordance: IAutoMovieAffordance, local: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(affordance.frame.rotation, local);
}

test("takes the grip from behind over its whole height at half the grip depth", (): void => {
  const gun = lay({ gripDepth: 0.05, triggerReach: 0.07, triggerTravel: 0.005 }, 0.12);
  const grip = gun.affordance("grip");
  assert.ok(vclose(grip.frame.translation, { x: 0, y: 0.06, z: 0.025 }, 1e-15));
  assert.equal(grip.aperture, 0.05);
  assert.equal(grip.length, 0.12);
  // The palm's normal points back along -Z, the grip line runs up +Y.
  assert.ok(vclose(axis(grip, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: -1 }, 1e-12));
  assert.ok(vclose(axis(grip, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 }, 1e-12));
});

test("faces the trigger forward at its reach, 20 mm below the grip's top, with its travel", (): void => {
  for (const [reach, travel, top] of [
    [0.07, 0.005, 0.12],
    [0.062, 0.0035, 0.1],
  ] satisfies [number, number, number][]) {
    const gun = lay({ gripDepth: 0.05, triggerReach: reach, triggerTravel: travel }, top);
    const trigger = gun.affordance("trigger");
    assert.ok(vclose(trigger.frame.translation, { x: 0, y: top - 0.02, z: reach }, 1e-15));
    assert.equal(trigger.travel, travel);
    assert.deepEqual(trigger.parts, ["trigger"]);
    assert.ok(vclose(axis(trigger, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, 1e-12));
  }
});
