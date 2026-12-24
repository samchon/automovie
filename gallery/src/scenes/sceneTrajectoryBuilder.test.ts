import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "./package/SceneArchetype";
import { sceneTrajectoryBuilder } from "./sceneTrajectoryBuilder";

function moving(producer: string, params: IPlaygroundComposition.IObjectParameters = {}): IPlaygroundComposition.IObject {
  return {
    subject: "mover", producer, params, x: 0, z: 0, yaw: 0,
    trajectory: { legs: [{ kind: "straight", length: 4 }], cruise: 1 },
  };
}

/**
 * An object that states a trajectory is driven, or says why it is not.
 *
 * 1. A model that cannot be built returns its own findings, which name the object. It is not
 *    said to lack a driver.
 * 2. A model that is built and has no driver is refused for that.
 */
test("an object with a trajectory names what keeps it from being driven", (): void => {
  const unbuilt = moving("createDog", { mass: -1 });
  const model = SceneArchetype.prepare(unbuilt);
  const refused = sceneTrajectoryBuilder(unbuilt);
  assert.ok(!model.success && !refused.success);
  assert.deepEqual(refused.errors.map(({ reason }) => reason), model.errors.map(({ reason }) => reason));
  for (const { location } of refused.errors) assert.equal(location?.subject, "mover");

  const still = sceneTrajectoryBuilder(moving("createTable", { kind: "desk", length: 1.4, mass: 30 }));
  assert.ok(!still.success);
  assert.deepEqual(still.errors.map(({ path, value }) => [path, value]), [["trajectory.producer", "createTable"]]);
});
