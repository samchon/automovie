import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { TUMBLE_SUPPORTED } from "./TUMBLE_SUPPORTED";

test("reads the support only on its clock and the family and decisive instant only after the support", async (): Promise<void> => {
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
  const unclocked: IAutoMovieMotionError = readMotionFinding(TUMBLE_SUPPORTED(context, { operands: [support] }));
  assert.equal(unclocked.axis, "clocks[0]");
  assert.equal(reads, 0, "no clock, no support");

  const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult<string>(context, {
      phases: [{ name: "feetDown", length: 1, fixed: true }],
    }),
  );
  let named: number = 0;
  let decided: number = 0;
  const unsupported: IAutoMovieMotionError = readMotionFinding(TUMBLE_SUPPORTED(context, {
    clocks: [phases],
    get family(): "roundOff" {
      ++named;
      return "roundOff";
    },
    get decisive(): string {
      ++decided;
      return "feetDown";
    },
  }));
  assert.equal(unsupported.kind, "parameter");
  assert.equal(unsupported.axis, "operands[0]");
  assert.equal(named, 0, "a refused support names no family");
  assert.equal(decided, 0, "a refused support decides nothing");
});
