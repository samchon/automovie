import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { compileCheckedPart } from "./compileCheckedPart";
import { compileMotionReadings } from "./compileMotionReadings";

test("an unmet prerequisite keeps ordered findings and stops later reads", (): void => {
  const seen: number[] = [];
  const read: ReturnType<typeof compileMotionReadings<number, number>> =
    compileMotionReadings((value: number): ReturnType<typeof admitHumanNumericRange> => {
      seen.push(value);
      const admission: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
        "height", value, { kind: "range", minimum: 0, maximum: null, unit: "m" },
      );
      return { ...admission, warnings: [toHumanMotionError({
        kind: "parameter", axis: "height", value, reason: "Estimated height.", fix: "Measure the height.",
      }, 0, undefined, "warning")] };
    });
  const result: ReturnType<typeof read> = read([1, 2, -1, 4]);
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.axis, "height");
  assert.equal(result.value, null);
  assert.deepEqual(seen, [1, 2, -1]);
  assert.deepEqual(result.warnings?.map((warning: IAutoMovieMotionError): unknown => warning.value), [1, 2, -1]);
  const complete: ReturnType<typeof read> = read([5, 0]);
  assert.ok(complete.success);
  assert.deepEqual(complete.value, [5, 0]);
  assert.deepEqual(complete.warnings?.map((warning: IAutoMovieMotionError): unknown => warning.value), [5, 0]);
});

test("a provisional hand layer publishes only with its admitted companion", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "end"> = requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult<"hold">(context, {
      phases: [{ name: "hold", length: 1, fixed: true }],
    }),
  );
  const fit: ReturnType<typeof compileCheckedPart<"handShape", "handShape">> =
    compileCheckedPart("handShape", "handShape");
  for (const limit of [0, null]) {
    const parts: ReturnType<typeof fit> = fit(context, phases, context, {
      type: "handShape", props: { side: "left", shape: "flat", start: "start" },
    }, (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined => {
      const count: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
        "tracks", part.tracks.length, { kind: "range", minimum: 0, maximum: limit, unit: "" },
      );
      return count.success ? undefined : count;
    }, {
      type: "handShape",
      get props(): { side: "right"; shape: "flat"; start: "start" } {
        assert.equal(limit, null);
        return { side: "right", shape: "flat", start: "start" };
      },
    });
    assert.equal(parts.length, limit === null ? 2 : 1);
    for (const outcome of parts) {
      assert.ok("success" in outcome);
      assert.equal(outcome.success, limit === null);
      if (!outcome.success) {
        assert.equal(outcome.value, null);
        assert.equal(outcome.errors[0]!.axis, "tracks");
      }
    }
  }
});
