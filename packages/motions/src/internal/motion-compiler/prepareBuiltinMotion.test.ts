import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareBuiltinMotion } from "./prepareBuiltinMotion";

test("only the reached builtin is compiled and each use resolves a fresh clock", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext =
    motionActionContext(await humanFixtureBody("m-average"), {}, { offset: 8 });
  const names: string[] = [];
  function declare(name: string): ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> {
    names.push(name);
    return AutoMovieMotionCompiler.human<"hold">({
      type: "human",
      timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
      base: { type: "entered", props: {} },
      parts: [],
      policy: { family: name },
    });
  }
  const selected: ReturnType<typeof declare> = prepareBuiltinMotion<"hold">((): ReturnType<typeof declare> => declare("selected"));
  const other: ReturnType<typeof declare> = prepareBuiltinMotion<"hold">((): ReturnType<typeof declare> => declare("other"));
  assert.deepEqual(names, []);
  const first: IAutoMovieMotionHumanPrepared = requireMotionValue(selected(context));
  assert.equal(first.family, "selected");
  assert.equal(first.end, 1);
  assert.deepEqual(names, ["selected"]);
  const denied: ReturnType<typeof selected> = selected(context, { lengths: { hold: -1 } });
  assert.ok(!denied.success);
  assert.equal(denied.errors[0]!.axis, "phases[0].length");
  const next: IAutoMovieMotionHumanPrepared =
    requireMotionValue(selected(context, { lengths: { hold: 2 } }));
  assert.equal(next.end, 2);
  assert.equal(first.end, 1);
  assert.deepEqual(names, ["selected"]);
  assert.equal(requireMotionValue(other(context)).family, "other");
  assert.deepEqual(names, ["selected", "other"]);
});
