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
 * 3. A model that comes beside errors keeps its driver. Its errors are told where it is placed.
 */
test("an object with a trajectory names what keeps it from being driven", (): void => {
  const unbuilt = moving("createTable", { kind: "retired" });
  const model = SceneArchetype.prepare(unbuilt);
  const refused = sceneTrajectoryBuilder(unbuilt);
  assert.ok(!model.success && model.value === null && !refused.success);
  assert.ok(refused.errors.length > 0);
  assert.deepEqual(refused.errors.map(({ reason }) => reason), model.errors.map(({ reason }) => reason));
  for (const { location } of refused.errors) assert.equal(location?.subject, "mover");

  const still = sceneTrajectoryBuilder(moving("createTable", { kind: "desk", length: 1.4, mass: 30 }));
  assert.ok(!still.success);
  assert.deepEqual(still.errors.map(({ path, value }) => [path, value]), [["trajectory.producer", "createTable"]]);

  const faulty = moving("createDog", { mass: -1 });
  const drawn = SceneArchetype.prepare(faulty);
  assert.ok(!drawn.success && drawn.value !== null);
  const driven = sceneTrajectoryBuilder(faulty);
  assert.ok(driven.success);
  assert.equal(driven.value, "AutoMovieMotionLegged.move");
});
