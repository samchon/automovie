import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolvableWindow } from "./resolvableWindow";

describe("resolvableWindow", () => {
  const chain = { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" } as never;
  test("holds when every chain bone is reachable", () => {
    assert.ok(resolvableWindow(chain, { reachableBones: ["hips", "leftUpperLeg", "leftLowerLeg", "leftFoot"] } as never));
  });
  test("fails when any chain bone is unreachable", () => {
    assert.ok(!resolvableWindow(chain, { reachableBones: ["hips", "leftUpperLeg", "leftLowerLeg"] } as never));
  });
});
