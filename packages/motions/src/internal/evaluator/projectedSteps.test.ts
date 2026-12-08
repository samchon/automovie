import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

import type { IRead } from "./IRead";
import type { IStep } from "./IStep";
import { projectedSteps } from "./projectedSteps";

const NOOP = (read: IRead): IRead => read;

function step(
  channel: AutoMovieMotionHumanChannel,
  dependencies?: readonly AutoMovieMotionHumanChannel[],
): IStep {
  return {
    reads: (_t: number, demand?: readonly AutoMovieMotionHumanChannel[]): boolean =>
      demand === undefined || demand.includes(channel),
    lay: NOOP,
    ...(dependencies === undefined ? {} : { dependencies }),
  };
}

describe("projectedSteps", () => {
  test("pulls ancestor dependencies backward while preserving forward execution order and skipping unused steps", () => {
    const rootStep = step("root");
    const trunkStep = step("trunk", ["root"]);
    const leftLegStep = step("leftLeg", ["root"]);
    const rightArmStep = step("rightArm", ["trunk", "root"]);
    const lateRootStep = step("root");

    const steps: readonly IStep[] = [
      rootStep,
      trunkStep,
      leftLegStep,
      rightArmStep,
      lateRootStep,
    ];

    // Demanding only rightArm selects root -> trunk -> rightArm in order,
    // excluding leftLeg AND excluding lateRootStep (which comes after rightArm).
    assert.deepEqual(projectedSteps(steps, 0.5, ["rightArm"]), [
      rootStep,
      trunkStep,
      rightArmStep,
    ]);

    // Demanding leftLeg selects only root -> leftLeg.
    assert.deepEqual(projectedSteps(steps, 0.5, ["leftLeg"]), [
      rootStep,
      leftLegStep,
    ]);
  });
});
