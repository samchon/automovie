import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISoftWearableActor } from "./ISoftWearableActor";
import { prepareSoftWearableResolvedBone } from "./prepareSoftWearableResolvedBone";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const head: IAutoMovieResolvedBone = {
  bone: "head",
  localRotation: identity,
  worldPosition: { x: 0, y: 1.6, z: 0 },
  worldRotation: identity,
};

/** An actor holding records at the head's humanoid index, five. */
function actor(record: IAutoMovieResolvedBone | undefined, repeated: boolean): ISoftWearableActor {
  const records: (IAutoMovieResolvedBone | undefined)[] = [];
  const flags: boolean[] = [];
  records[5] = record;
  flags[5] = repeated;
  return { records, repeated: flags };
}

test("reads the required bone's record", () => {
  assert.equal(prepareSoftWearableResolvedBone("head")(actor(head, false), 0), head);
});

test("refuses a missing or repeated bone at the read", () => {
  const read = prepareSoftWearableResolvedBone("head");
  assert.throws(() => read(actor(undefined, false), 2), {
    message: 'wearable soft frame[2] is missing bone "head"',
  });
  assert.throws(() => read(actor(head, true), 3), {
    message: 'wearable soft frame[3] repeats bone "head"',
  });
});
