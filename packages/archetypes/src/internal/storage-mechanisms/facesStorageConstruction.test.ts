import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { StorageConstructionBuilder } from "./StorageConstructionBuilder";
import { STORAGE_UNITS } from "./STORAGE_UNITS";
import { facesStorageConstruction } from "./facesStorageConstruction";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12, JSON.stringify(actual));
}

/** A 0.8 m wide, 2 m tall, 0.6 m deep case's faces. */
function built() {
  const builder: StorageConstructionBuilder = new AutoMovieArchetypeBuilder({
    material: "wood",
    name: "case",
    draw: new AutoMovieArchetypeDrawSession("storage", STORAGE_UNITS, undefined),
  });
  builder.box("case", AutoMovieEngineVector3.create(0.8, 2, 0.6), AutoMovieEngineVector3.create(0, 1, 0));
  facesStorageConstruction(builder, 0.8, 2, 0.6);
  return builder.build(50);
}

test("pushes on the +X side at mid height, its normal out along +X and its width running front to back", (): void => {
  const push = built().affordance("push");
  near(push.frame.translation, { x: 0.4, y: 1, z: 0 });
  near(AutoMovieEngineQuaternion.rotateVector(push.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 });
  near(AutoMovieEngineQuaternion.rotateVector(push.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 0, z: 1 });
  assert.deepEqual([push.width, push.depth], [0.6, 2]);
});

test("lays the top surface level on the case's height over its whole width and depth", (): void => {
  const top = built().affordance("top");
  near(top.frame.translation, { x: 0, y: 2, z: 0 });
  near(AutoMovieEngineQuaternion.rotateVector(top.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 1, z: 0 });
  assert.deepEqual([top.width, top.depth], [0.8, 0.6]);
});
