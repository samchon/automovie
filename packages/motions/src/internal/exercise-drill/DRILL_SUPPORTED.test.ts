import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { DRILL_SUPPORTED } from "./DRILL_SUPPORTED";

test("reads the drill's support only on its clock and its cuts only after the support", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  let reads: number = 0;
  const support: IAutoMovieMotionHumanPartSupport<string> = {
    type: "support",
    get props(): IAutoMovieMotionHumanPartSupport<string>["props"] {
      ++reads;
      return { contacts: [] };
    },
  };
  const unclocked: IAutoMovieMotionError = readMotionFinding(DRILL_SUPPORTED(context, { operands: [support] }));
  assert.equal(unclocked.axis, "clocks[0]");
  assert.equal(reads, 0, "no clock, no support");

  const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult<string>(context, {
      phases: [{ name: "enter", length: 1, fixed: true }],
    }),
  );
  const unsupported: IAutoMovieMotionError = readMotionFinding(DRILL_SUPPORTED(context, {
    clocks: [phases],
    get interrupts(): IAutoMovieMotionHumanPreparedCuts {
      throw new Error("A refused support publishes no cuts.");
    },
  }));
  assert.equal(unsupported.kind, "parameter");
  assert.equal(unsupported.axis, "operands[0]");
});
