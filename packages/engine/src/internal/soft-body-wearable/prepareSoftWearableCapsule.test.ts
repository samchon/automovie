import type {
  IAutoMovieResolvedBone,
  IAutoMovieSoftBodyResolvedCapsule,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISoftWearableActor } from "./ISoftWearableActor";
import { prepareSoftWearableCapsule } from "./prepareSoftWearableCapsule";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const upper: IAutoMovieResolvedBone = {
  bone: "leftUpperArm",
  localRotation: identity,
  worldPosition: { x: 0.2, y: 1.4, z: 0 },
  worldRotation: identity,
};
const lower: IAutoMovieResolvedBone = {
  bone: "leftLowerArm",
  localRotation: identity,
  worldPosition: { x: 0.45, y: 1.4, z: 0 },
  worldRotation: identity,
};

/** An actor with the upper and lower arm at humanoid indices 10 and 11. */
function arm(): ISoftWearableActor {
  const records: (IAutoMovieResolvedBone | undefined)[] = [];
  records[10] = upper;
  records[11] = lower;
  return { records, repeated: [] };
}

const read = prepareSoftWearableCapsule(
  {
    kind: "body-capsule",
    id: "forearm",
    actor: "hero",
    capsule: { from: "leftUpperArm", to: "leftLowerArm", radius: 0.04 },
  },
  1,
);

test("spans the capsule between its bones' world positions", () => {
  const capsule: IAutoMovieSoftBodyResolvedCapsule = read(
    { nodes: [], actors: [undefined, arm()] },
    0,
  );
  assert.deepEqual(capsule, {
    id: "forearm",
    from: { x: 0.2, y: 1.4, z: 0 },
    to: { x: 0.45, y: 1.4, z: 0 },
    radius: 0.04,
  });
  // The ends are copies, so the sample cannot alias the frame's records.
  assert.notEqual(capsule.from, upper.worldPosition);
  assert.notEqual(capsule.to, lower.worldPosition);
});

test("refuses a frame without the capsule's actor at its place", () => {
  assert.throws(() => read({ nodes: [], actors: [arm()] }, 4), {
    message: 'wearable soft frame[4] is missing capsule actor "hero"',
  });
});

test("refuses an actor missing one of the capsule's bones", () => {
  const actor: ISoftWearableActor = arm();
  (actor.records as (IAutoMovieResolvedBone | undefined)[])[11] = undefined;
  assert.throws(() => read({ nodes: [], actors: [undefined, actor] }, 2), {
    message: 'wearable soft frame[2] is missing bone "leftLowerArm"',
  });
});
