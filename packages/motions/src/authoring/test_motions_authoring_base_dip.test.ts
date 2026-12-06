import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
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
 * Pin the vertical dip and the two displayed plants.
 *
 * Scenarios:
 * 1. A 10 cm dip reaches its deepest key and returns to the entry height.
 * 2. Both ankles retain their entry positions at and between the keys.
 * 3. A dip of twice the hip height refuses before sampling.
 */
export async function test_motions_authoring_base_dip(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "down", length: 0.5, fixed: true, event: false },
      { name: "up", length: 0.5, fixed: true, event: false },
      { name: "rest", length: 0.5, fixed: true, event: false },
    ],
  });
  const times = { start: "down", deepest: "up", end: "rest" } as const;
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.dip(context, { phases, times, depth: 0.1 }),
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const feet = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
  const entry = context.entry.posture;
  for (const [time, depth] of [
    [0.75, 0.05],
    [0.5, 0.1],
    [1.25, 0],
    [0.25, 0.05],
  ] as const) {
    const posture = read(time, [], undefined, entry);
    assert.ok(
      nclose(posture.root.y, entry.root.y - depth, 1e-8),
      `depth at ${time} s`,
    );
    const shown = feet.map(display(posture));
    for (const side of ["left", "right"] as const)
      assert.ok(vclose(
        shown[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition,
        context.entry.feet[side].ankle,
        AutoMovieEngineFilmTolerance.SITE,
      ));
  }
  assert.equal(motion.events.find(({ name }) => name === "deepest")?.time, 0.5);
  assert.equal(motion.events.find(({ name }) => name === "upright")?.time, 1);
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.dip(context, {
      phases,
      times,
      depth: 2 * body.measure.hipHeight,
    }),
  );
  assert.equal(refused?.kind, "reach");
  assert.equal(refused?.axis, "depth");
}
