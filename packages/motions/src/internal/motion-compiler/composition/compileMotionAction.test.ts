import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareActionSummary } from "../../action-preparation/prepareActionSummary";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { compileMotionAction } from "./compileMotionAction";
import { compileMotionSummary } from "./compileMotionSummary";
import type { IMotionActionRequests } from "./IMotionActionRequests";

test("a rejected two-item placement consumes no cut policy", async (): Promise<void> => {
  const place: ReturnType<typeof compileMotionAction<"selectivePlacement">> =
    compileMotionAction("selectivePlacement", prepareActionSummary);
  const context: IMotionActionRequests["selectivePlacement"][0] = {
    ...await motionCompilerEntry(),
    params: {
      id: "put-one-away", performer: "a", hand: "left",
      selected: { prop: "coin", grip: "rim" },
      retained: { prop: "coin", grip: "rim" },
      table: { prop: "desk", face: "top", mark: { x: 0, y: 0, z: 0 } },
    },
  };
  const result: ReturnType<typeof place> = place(context, {
    get interrupts(): never { throw new Error("A missing base has no cut window."); },
  });
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors.map((e: IAutoMovieMotionError): string => e.path), ["selectiveSetDown.items"]);
});

test("a refused pole stroke keeps the glide and precedes a missing decisive cue", async (): Promise<void> => {
  const context: IMotionActionRequests["snowGlide"][0] = {
    ...await motionCompilerEntry(),
    params: {
      duration: 2, speed: 1,
      nordic: { hand: "right", on: "absent", grip: "handle", window: { start: 0.5, end: 1.5 }, kick: 0.05 },
    },
  };
  const options: IMotionActionRequests["snowGlide"][1] = { interrupts: {}, yields: ["leftArm"] };
  for (const requireCatch of [false, true]) {
    const glide: ReturnType<typeof compileMotionAction<"snowGlide">> = compileMotionAction(
      "snowGlide",
      requireCatch ? compileMotionSummary("tail", { decisive: "poleCatch" }) : prepareActionSummary,
    );
    const result: ReturnType<typeof glide> = glide(context, options);
    assert.ok(!result.success && result.value !== null);
    assert.deepEqual(result.errors.map((e: IAutoMovieMotionError): string => e.path),
      requireCatch ? ["nordic.on", "decisive"] : ["nordic.on"]);
    assert.ok(nclose(result.value.end, 2));
    assert.equal(result.value.interrupts, options.interrupts);
    assert.equal(result.value.yields, options.yields);
    const posture: IAutoMovieMotionHumanPreparedPosture | undefined = result.value.tracks.find(
      (track: (typeof result.value.tracks)[number]): track is IAutoMovieMotionHumanPreparedPosture =>
        track.type === "posture" && !track.over,
    );
    assert.ok(posture);
    assert.ok(posture.read(2).root.z > posture.read(0).root.z);
  }
});
