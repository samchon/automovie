import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../compiler/AutoMovieMotionCompiler";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";

test("each use of a compiled template resolves a fresh clock", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext =
    motionActionContext(await humanFixtureBody("m-average"), {}, { offset: 8 });
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> =
    AutoMovieMotionCompiler.human<"hold">({
      type: "human",
      timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
      base: { type: "entered", props: {} },
      parts: [],
      policy: { family: "held" },
    });
  const first: IAutoMovieMotionHumanPrepared = requireMotionValue(prepare(context));
  assert.equal(first.family, "held");
  assert.equal(first.end, 1);
  const denied: ReturnType<typeof prepare> = prepare(context, { lengths: { hold: -1 } });
  assert.ok(!denied.success);
  assert.equal(denied.errors[0]!.axis, "phases[0].length");
  const next: IAutoMovieMotionHumanPrepared =
    requireMotionValue(prepare(context, { lengths: { hold: 2 } }));
  assert.equal(next.end, 2);
  assert.equal(first.end, 1);
});
