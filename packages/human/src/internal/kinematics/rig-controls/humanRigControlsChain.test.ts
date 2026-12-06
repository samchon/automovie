import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanRigControlsChain } from "./humanRigControlsChain";

describe("humanRigControlsChain", () => {
  test("stops an arm at the forearm, without the wrist or hand", () => {
    assert.deepEqual(humanRigControlsChain({ region: "arm", side: "right" }), [
      "arms.right.shoulderGirdle.elevation",
      "arms.right.shoulderGirdle.upwardRotation",
      "arms.right.shoulderGirdle.protraction",
      "arms.right.shoulder.flexion",
      "arms.right.shoulder.abduction",
      "arms.right.shoulder.rotation",
      "arms.right.elbow.flexion",
      "arms.right.forearm.pronation",
    ]);
  });

  test("runs a leg from the hip through the hindfoot and midfoot, without the toes", () => {
    assert.deepEqual(humanRigControlsChain({ region: "leg", side: "left" }), [
      "legs.left.hip.flexion",
      "legs.left.hip.abduction",
      "legs.left.hip.rotation",
      "legs.left.knee.flexion",
      "legs.left.knee.rotation",
      "legs.left.ankle.dorsiflexion",
      "legs.left.foot.subtalarInversion",
      "legs.left.foot.midfootSupination",
    ]);
  });

  test("gives a toe its own chain", () => {
    assert.deepEqual(humanRigControlsChain({ region: "toe", side: "left", digit: "hallux" }), [
      "legs.left.foot.hallux.mtpFlexion",
      "legs.left.foot.hallux.mtpAbduction",
      "legs.left.foot.hallux.ipFlexion",
    ]);
  });

  test("returns a fresh list on every call", () => {
    const arm = humanRigControlsChain({ region: "arm", side: "right" });
    arm.length = 0;
    assert.equal(humanRigControlsChain({ region: "arm", side: "right" }).length, 8);
  });
});
