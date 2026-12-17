import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPosture,
} from "../../../index";
import { evaluatorPrepareRead } from "../../evaluator/evaluatorPrepareRead";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";

test("a reached wall input binds once, holds the displayed palm and leaves on its own cue", async (): Promise<void> => {
  type Phase = "approach" | "touch" | "release";
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const body: IAutoMovieMotionHumanBody = context.body;
  const shoulder: IAutoMovieVector3 = body.poseResolution.prepareBones(["rightUpperArm"])
    .map(context.entry.pose)[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
  const point: IAutoMovieVector3 = { x: shoulder.x, y: shoulder.y - 0.25, z: shoulder.z + 0.45 };
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<Phase>> =
    AutoMovieMotionCompiler.human<Phase>({
      type: "human", timing: { type: "sequence", props: { phases: [
        { name: "approach", length: 0.75, fixed: true, event: false },
        { name: "touch", length: 0.5, fixed: true },
        { name: "release", length: 0.75, fixed: true },
      ] } },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "reachArm", index: 0 }],
      policy: { family: "mimeWall", decisive: "touch" },
    });
  let reads: number = 0;
  function run(position: IAutoMovieVector3, approach: number): ReturnType<typeof prepare> {
    return prepare(context, {
      lengths: { approach },
      get operands(): readonly IAutoMovieMotionHumanPartReachArm<Phase | "end">[] {
        ++reads;
        return [{ type: "reachArm", props: {
          side: "right", shape: "flat", recourse: [], back: "end",
          stages: [{
            type: "goal", start: "touch", end: "release", touch: true, goal: {
              effector: { type: "hand", side: "right", surface: "palm" }, align: "contact",
              target: { type: "world", transform: {
                position, rotation: AutoMovieCoreMath.rotationBetween({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }),
              } },
            },
          }],
        } }];
      },
    });
  }
  assert.equal(run(point, -1).success, false);
  assert.equal(reads, 0);
  const prepared: ReturnType<typeof prepare> = run(point, 0.75);
  assert.ok(prepared.success);
  assert.equal(reads, 1);
  const read: ReturnType<typeof evaluatorPrepareRead> =
    evaluatorPrepareRead(body, prepared.value);
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body, context.entry.pose);
  const hand: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "palm", "flat");
  for (const time of [1.25, 2, 0.75, 1, 1.25]) {
    const palm: IAutoMovieMotionHumanHand.IFrame = hand(display(read(time, [], undefined, context.entry.posture)));
    assert.equal(AutoMovieCoreVector3.distance(palm.point, point) <= AutoMovieCoreFilmTolerance.SITE, time !== 2);
  }
  assert.equal(reads, 1);
  const refused: ReturnType<typeof prepare> = run({ ...point, z: point.z + 5 }, 0.75);
  assert.ok(!refused.success);
  assert.ok(refused.errors.length > 0);
  assert.equal(reads, 2);
});
