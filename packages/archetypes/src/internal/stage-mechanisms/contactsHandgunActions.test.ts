import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeHandgun } from "../../weapons/AutoMovieArchetypeHandgun";
import { contactsHandgunActions } from "./contactsHandgunActions";
import { HANDGUN_UNITS } from "./HANDGUN_UNITS";

const D: Readonly<Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>>> = { sightRadius: 0.16, gripDepth: 0.05, triggerReach: 0.07, triggerTravel: 0.005 };

function lay(mouth: "socket" | "surface") {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeHandgun.Affordance, AutoMovieArchetypeHandgun.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "contacts",
      material: "composite",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHandgun.Dimension>("handgun", HANDGUN_UNITS, undefined),
    });
  builder.box("trigger", { x: 0.008, y: 0.02, z: 0.006 }, { x: 0, y: 0.08, z: 0.067 });
  contactsHandgunActions(builder, D, 0.12, 0.03, 0.2, mouth);
  return builder.build(1);
}

test("sets the front sight a sight radius ahead of the rear, both 7.5 mm over the bore", (): void => {
  const gun = lay("surface");
  assert.ok(vclose(gun.affordance("sight").frame.translation, { x: 0, y: 0.1275, z: 0.03 }, 1e-15));
  assert.ok(vclose(gun.affordance("frontSight").frame.translation, { x: 0, y: 0.1275, z: 0.19 }, 1e-15));
});

test("opens the muzzle on the bore line at the muzzle, facing +Z, as the kind asked", (): void => {
  for (const mouth of ["socket", "surface"] satisfies ("socket" | "surface")[]) {
    const muzzle = lay(mouth).affordance("muzzle");
    assert.equal(muzzle.kind, mouth);
    assert.deepEqual(muzzle.frame.translation, { x: 0, y: 0.12, z: 0.2 });
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(muzzle.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, 1e-12));
  }
});
