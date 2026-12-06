import type { IAutoMovieBeatEndActorState, IAutoMovieStagedSetSuccess } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resumePoses } from "./resumePoses";

const pose = { skeleton: "rig", root: null, joints: [{ bone: "head", flexion: 10, abduction: 0, twist: 0 }] };
const staged = {
  scene: { id: "s", nodes: [{ id: "a", pose: null }, { id: "b", pose: null }] },
} as unknown as IAutoMovieStagedSetSuccess;

describe("resumePoses", (): void => {
  test("returns the staged set itself without a prior beat", (): void => {
    assert.equal(resumePoses(staged, null), staged);
  });

  test("gives each prior actor a copy of its end pose and keeps other nodes", (): void => {
    const prior = new Map([["a", { pose } as unknown as IAutoMovieBeatEndActorState]]);
    const resumed = resumePoses(staged, prior);
    assert.deepEqual(resumed.scene.nodes[0]!.pose, pose);
    assert.notEqual(resumed.scene.nodes[0]!.pose, pose);
    assert.equal(resumed.scene.nodes[1], staged.scene.nodes[1]);
    assert.equal(staged.scene.nodes[0]!.pose, null);
  });
});
