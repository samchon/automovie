import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeStageWeaponProp } from "../../props/AutoMovieArchetypeStageWeaponProp";
import { STAGE_SHAFT_UNITS } from "./STAGE_SHAFT_UNITS";
import { addEdgeStagePoleBladeProp } from "./addEdgeStagePoleBladeProp";

function builder(): AutoMovieArchetypeBuilder<AutoMovieArchetypeStageWeaponProp.Affordance, AutoMovieArchetypeStageWeaponProp.Dimension> {
  const made: AutoMovieArchetypeBuilder<AutoMovieArchetypeStageWeaponProp.Affordance, AutoMovieArchetypeStageWeaponProp.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "pole",
      material: "foam",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeStageWeaponProp.Dimension>("stageWeaponProp", STAGE_SHAFT_UNITS, undefined),
    });
  made.rod("shaft", 0.02, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
  return made;
}

function axis(rotation: { x: number; y: number; z: number; w: number }, local: { x: number; y: number; z: number }) {
  return AutoMovieEngineQuaternion.rotateVector(rotation, local);
}

test("marks the right edge's middle, facing out of a straight edge along +X", (): void => {
  const made = builder();
  addEdgeStagePoleBladeProp(made, "edge", [0.5, -0.1, 0.1], [1, -0.1, 0.1], 2);
  const edge = made.build(1).affordance("edge");
  assert.ok(vclose(edge.frame.translation, { x: 0.2, y: 1.5, z: 0 }, 1e-15));
  assert.ok(vclose(axis(edge.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 }, 1e-12));
  assert.ok(vclose(axis(edge.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 }, 1e-12));
});

test("turns the out direction square to a slanted edge, away from the blade", (): void => {
  const made = builder();
  addEdgeStagePoleBladeProp(made, "side-edge", [0.6, -0.02, 0.02], [0.8, -0.02, 0.1], 1);
  const edge = made.build(1).affordance("side-edge");
  const out = axis(edge.frame.rotation, { x: 0, y: 1, z: 0 });
  const along = AutoMovieEngineVector3.normalize({ x: 0.08, y: 0.2, z: 0 });
  assert.ok(Math.abs(AutoMovieEngineVector3.dot(out, along)) <= 1e-12);
  assert.ok(out.x > 0 && out.y < 0);
  assert.ok(vclose(edge.frame.translation, { x: 0.06, y: 0.7, z: 0 }, 1e-15));
});
