import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { heldToolContext } from "../../test/motions/heldToolContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareCustodyTool } from "./prepareCustodyTool";

test("wields the prop in the hand that enters holding it", async () => {
  const { context } = await heldToolContext();
  const act = context({});
  const phases = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(act, {
      phases: [{ name: "work", length: 1, fixed: true, event: false }],
    }),
  );
  assert.deepEqual(
    requireMotionValue(
      prepareCustodyTool(act, phases, { prop: "resting", tip: "tip" }, "tool"),
    ).wields,
    { prop: "resting", side: "left", tip: "tip" },
  );

  const other = readMotionFinding(
    prepareCustodyTool(
      act,
      phases,
      { prop: "resting", side: "right", tip: "tip" },
      "tool",
    ),
  );
  assert.deepEqual([other.kind, other.axis], ["affordance", "tool.props.side"]);

  const missing = readMotionFinding(
    prepareCustodyTool(
      act,
      phases,
      { prop: "tool", tip: "tip", edge: "blade" },
      "tool",
    ),
  );
  assert.deepEqual(
    [missing.kind, missing.axis, missing.feasible],
    [
      "affordance",
      "tool.props.edge",
      { kind: "alternatives", values: ["tip"] },
    ],
  );
});
