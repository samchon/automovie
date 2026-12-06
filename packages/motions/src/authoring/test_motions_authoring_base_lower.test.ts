import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Verify the hand target, body depth and phase placement of Base.lower.
 *
 * Scenarios:
 * 1. The automatic floor reach lowers the hips into a squat.
 * 2. A knee-high point is reached by stooping, with both feet bearing.
 * 3. The body holds outside the declared interval and refuses a reaching-hand brace.
 *
 */
export async function test_motions_authoring_base_lower(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}),
    settled: true,
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "before", length: 0.25, fixed: true, event: false },
      { name: "down", length: 1.55, fixed: true, event: false },
      { name: "up", length: 1.35, fixed: true, event: false },
      { name: "after", length: 0.3, fixed: true, event: false },
    ],
  });
  const times = { start: "down", deepest: "up", end: "after" } as const;
  const shoulder: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!;
  const foot: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.rightFoot]!;
  const point: IAutoMovieVector3 = {
    x: shoulder.x,
    y: 0,
    z: foot.z + body.measure.footLength,
  };
  const low: IAutoMovieMotionHumanPosture = lower(point);
  const high: IAutoMovieMotionHumanPosture = lower({
    ...point,
    y: body.measure.ankleHeight + body.measure.shank,
  });
  assert.ok(low.root.y + 0.15 * body.measure.shank < high.root.y);

  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.lower(context, {
      phases,
      times,
      goal: goal(point),
      hand: "right",
      brace: "right",
    }),
  );
  assert.equal(refused?.kind, "parameter");
  assert.equal(refused?.axis, "brace");

  function lower(position: IAutoMovieVector3): IAutoMovieMotionHumanPosture {
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.lower(context, {
        phases,
        times,
        goal: goal(position),
      }),
      parts: [],
    });
    assert.ok(
      nclose(motion.events.find(({ name }) => name === "deepest")!.time, 1.8),
    );
    assert.ok(
      nclose(motion.events.find(({ name }) => name === "upright")!.time, 3.15),
    );
    for (const foot of ["leftFoot", "rightFoot"] as const)
      assert.ok(motion.contacts.some(({ part, kind, start, end }) =>
        part === foot && kind === "plant" && start === 0 && end === 1,
      ));

    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const palm = AutoMovieMotionHumanHandFrame.prepareOfPose(
      body,
      "right",
      "palm",
      "flat",
    );
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const deepest: IAutoMovieMotionHumanPosture = read(
      1.8,
      [],
      undefined,
      entry,
    );
    assert.ok(
      AutoMovieEngineVector3.distance(palm(display(deepest)).point, position) <= AutoMovieEngineFilmTolerance.SITE,
    );
    assert.ok(
      vclose(
        read(0.1, [], undefined, entry).root,
        read(0.25, [], undefined, entry).root,
        1e-9,
      ),
    );
    assert.ok(
      vclose(
        read(3.15, [], undefined, entry).root,
        read(motion.end, [], undefined, entry).root,
        1e-9,
      ),
    );
    return deepest;
  }
}

/** Express the authored location as an upright world frame. */
function goal(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}
