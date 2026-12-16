import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieMotionHumanCarrying } from "../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { carryingTurn } from "./carryingTurn";

const PARAMS: AutoMovieMotionHumanCarrying.ITurn = {
  prop: "crate",
  leftSite: "leftHandle",
  rightSite: "rightHandle",
  facing: { type: "yaw", yaw: 90 },
  seconds: 1.2,
};

describe("carryingTurn", () => {
  test("refuses a seated entry and a non-positive turn duration", async () => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");

    const seated: ReturnType<typeof readMotionFinding> = readMotionFinding(carryingTurn(
      motionActionContext<AutoMovieMotionHumanCarrying.ITurn>(body, PARAMS, {
        base: { kind: "seated" },
      }),
    ));
    assert.equal(seated.kind, "base");

    const instant: ReturnType<typeof readMotionFinding> = readMotionFinding(carryingTurn(
      motionActionContext<AutoMovieMotionHumanCarrying.ITurn>(body, { ...PARAMS, seconds: 0 }),
    ));
    assert.deepEqual([instant.kind, instant.axis], ["parameter", "seconds"]);
  });
});
