import assert from "node:assert/strict";
import { test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { hangFrame } from "./hangFrame";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

test("hangFrame skips placing the frame for free roots and places only the top joint for hung limbs", (): void => {
  const freeStated = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 0.4 }, { length: 0.4 }]), fixed: false }],
    statements: [wishFrame({ id: "hold", of: onBody("arm", "tip"), hold: { x: 0, y: 0.5, z: 0 } })],
  });
  const freeProblem = stateProblem(askPose(freeStated));
  const freeState = readState(freeProblem, freeStated.pose);
  const freeAsk = [...freeProblem.ground.asks.values()].flat().find((one) => one.type === "hold")!;
  let freePlacingReads: number = 0;
  const freeScene = {
    ...freeState.scene,
    get placing() {
      ++freePlacingReads;
      return freeState.scene.placing;
    },
  };
  const unhung = hangFrame(freeProblem, freeScene, freeAsk.b, freeAsk.a);
  assert.equal(unhung.success, true);
  assert.equal(unhung.value, null);
  assert.equal(freePlacingReads, 0, "free root exits before placing the frame");

  // Positive control: fixed-root hung limb places only the parent joint anchor (1 read, not 2).
  const fixedStated = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 0.4 }, { length: 0.4 }]), fixed: true }],
    statements: [wishFrame({ id: "hold", of: onBody("arm", "tip"), hold: { x: 0, y: 0.5, z: 0 } })],
  });
  const fixedProblem = stateProblem(askPose(fixedStated));
  const fixedState = readState(fixedProblem, fixedStated.pose);
  const fixedAsk = [...fixedProblem.ground.asks.values()].flat().find((one) => one.type === "hold")!;
  let fixedPlacingReads: number = 0;
  const fixedScene = {
    ...fixedState.scene,
    get placing() {
      ++fixedPlacingReads;
      return fixedState.scene.placing;
    },
  };
  const hung = hangFrame(fixedProblem, fixedScene, fixedAsk.b, fixedAsk.a);
  assert.equal(hung.success, true);
  assert.ok(hung.value !== null && hung.value.from !== null);
  assert.ok(Math.abs(hung.value.most - 0.8) < 1e-12);
  assert.equal(fixedPlacingReads, 1, "hung limb places only its anchor joint frame");
});
