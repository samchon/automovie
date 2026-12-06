import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSnapHumanArmTrajectory } from "./prepareSnapHumanArmTrajectory";

describe("prepareSnapHumanArmTrajectory", () => {
  const grid: number[] = [0, 0.1, 0.2, 0.3, 0.4, 0.5];
  const snap = prepareSnapHumanArmTrajectory(grid);

  test("snaps each time to its nearest instant, between both ends", () => {
    assert.deepEqual(snap([0.12, 0.38]), [0, 1, 4, 5]);
  });

  test("keeps both ends however far the times are from them", () => {
    assert.deepEqual(snap([]), [0, 5]);
    assert.deepEqual(snap([0.26]), [0, 3, 5]);
  });

  test("keeps each instant once where times snap together or onto an end", () => {
    assert.deepEqual(snap([0.01, 0.19, 0.21, 0.49]), [0, 2, 5]);
  });

  test("snaps a time halfway between two instants to the later", () => {
    assert.deepEqual(snap([0.25]), [0, 3, 5]);
  });
});
