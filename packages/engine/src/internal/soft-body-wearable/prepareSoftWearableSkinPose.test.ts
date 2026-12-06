import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISoftWearableActor } from "./ISoftWearableActor";
import { prepareSoftWearableSkinPose } from "./prepareSoftWearableSkinPose";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const chest: IAutoMovieResolvedBone = {
  bone: "chest",
  localRotation: identity,
  worldPosition: { x: 0, y: 1.3, z: 0 },
  worldRotation: identity,
};
const head: IAutoMovieResolvedBone = {
  bone: "head",
  localRotation: identity,
  worldPosition: { x: 0, y: 1.6, z: 0 },
  worldRotation: identity,
};

/** An actor with the chest and head at humanoid indices 2 and 5. */
function torso(): ISoftWearableActor {
  const records: (IAutoMovieResolvedBone | undefined)[] = [];
  records[2] = chest;
  records[5] = head;
  return { records, repeated: [] };
}

test("reads the skin's bones in the order the skin weights name them", () => {
  const read = prepareSoftWearableSkinPose("hero", ["head", "chest"], 1);
  const bones: IAutoMovieResolvedBone[] = read(
    { nodes: [], actors: [undefined, torso()] },
    0,
  );
  assert.equal(bones.length, 2);
  assert.equal(bones[0], head);
  assert.equal(bones[1], chest);
});

test("reads no bones for a skin that weights none", () => {
  assert.deepEqual(
    prepareSoftWearableSkinPose("hero", [], 0)({ nodes: [], actors: [torso()] }, 0),
    [],
  );
});

test("refuses a frame without the skin actor at its place", () => {
  assert.throws(
    () =>
      prepareSoftWearableSkinPose("hero", ["chest"], 1)(
        { nodes: [], actors: [torso()] },
        6,
      ),
    { message: 'wearable soft frame[6] is missing skin actor "hero"' },
  );
});

test("refuses an actor missing a weighted bone", () => {
  assert.throws(
    () =>
      prepareSoftWearableSkinPose("hero", ["neck"], 0)(
        { nodes: [], actors: [torso()] },
        1,
      ),
    { message: 'wearable soft frame[1] is missing bone "neck"' },
  );
});
