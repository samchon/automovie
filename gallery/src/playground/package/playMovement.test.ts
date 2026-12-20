import type {
  IAutoMovieMotionMovementEntity,
  IAutoMovieRigidTransform,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import { assert, test } from "vitest";

import { playMovement } from "./playMovement";

const marker: IAutoMovieSuppliedModel = {
  type: "supplied-model",
  id: "marker",
  location: { file: "gallery/src/playground/package/playMovement.test.ts", line: 10, column: 7 },
  source: {
    type: "rig",
    entity: {
      profile: null,
      rig: {
        id: "marker",
        bones: [{
          bone: "root",
          parent: null,
          joint: { type: "fixed" },
          rest: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        }],
      },
      bodies: [],
      sites: [],
      slots: [],
      effectors: [],
    },
  },
};

const placement: IAutoMovieRigidTransform = {
  position: { x: 2, y: 1, z: -3 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const movement: IAutoMovieMotionMovementEntity = {
  type: "entity",
  model: { type: "reference", target: "supplied-model", id: marker.id, location: marker.location },
  course: { type: "placement", placement },
  start: 0,
  end: 2,
};

test("a placed rig keeps its sampled frames after another composition omits it", (): void => {
  const admitted = playMovement.rig(movement, { roots: [marker] });
  if (!admitted.success) assert.fail(admitted.errors[0]!.reason);
  assert.equal(admitted.value.entity.id, marker.id);
  assert.deepEqual(admitted.value.pose(2).root, placement);
  const missing = playMovement.rig(movement);
  if (missing.success) assert.fail("An earlier composition cannot supply this rig.");
  assert.isNotEmpty(missing.errors);
  assert.isNull(missing.value);
  assert.deepEqual(admitted.value.pose(0).root, placement);
});

test("a duplicate rig is refused before a movement is bound", (): void => {
  const result = playMovement.rigs(movement, { roots: [marker, marker] });
  if (result.success) assert.fail("Two declarations cannot share one model id.");
  assert.isNotEmpty(result.errors);
  assert.deepEqual(result.value, []);
});
