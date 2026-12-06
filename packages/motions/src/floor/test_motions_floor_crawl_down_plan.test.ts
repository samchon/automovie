import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Match crawl entry to its authored cue, supports and displayed stance.
 *
 * Scenarios:
 *
 * 1. Both palms plant at 0.5 s after the knees start bearing, and the
 *    crouched stance opens the crawl cut at 1.25 s.
 * 2. The hip centre stays low through the 0.25 s hold and replays out of order.
 * 3. A zero hold ends at the same cue. Zero time before or after the palms
 *    and a nonstanding entry return their named refusals.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the contact sequence, fixed clock, terminal posture and neighboring refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the public floor template on a stored human body and reads its contacts, cuts and evaluated hips.
 * @evidence contracts/development/testing.md#independent-expectations The requested 0.5 s, 0.75 s and 0.25 s place the contact, settle and end at independent seconds. The lowered hips and sustained palm and shin support distinguish the crouched stance from standing.
 */
export async function test_motions_floor_crawl_down_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: AutoMovieMotionHumanFloor.ICrawlDown = {
    toPalms: 0.5,
    settle: 0.75,
    hold: 0.25,
  };
  const context = motionActionContext(body, params, {
    seed: "floor-crawl-down",
    tempo: 1.25,
  });
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFloor.crawlDown(
    context,
  );
  assert.equal(motion.ends?.kind, "crouched");
  assert.equal(motion.decisive, "down");
  assert.ok(nclose(motion.end, 1.5));
  for (const [name, time] of [["palms", 0.5], ["down", 1.25]] as const)
    assert.ok(nclose(motion.events.find((event) => event.name === name)?.time ?? -1, time));
  assert.deepEqual(motion.interrupts.crawl?.[0]?.window, {
    start: "down",
    end: 1,
  });
  for (const side of ["left", "right"] as const) {
    const palm: IAutoMovieMotionHumanPreparedContact | undefined =
      motion.contacts.find(({ part }) => part === `${side}Hand`);
    const shin: IAutoMovieMotionHumanPreparedContact | undefined =
      motion.contacts.find(({ part }) => part === `${side}LowerLeg`);
    assert.ok(palm?.kind === "plant" && palm.support.kind === "ground" &&
      nclose(palm.start * motion.end, 0.5) && palm.end === 1);
    assert.ok(shin?.kind === "bear" && shin.support.kind === "ground" &&
      0 < shin.start && shin.start < palm.start && shin.end === 1);
  }

  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display: ReturnType<typeof motionActionContext.prepareDisplay> =
    motionActionContext.prepareDisplay(body);
  const hips = (t: number): IAutoMovieVector3 =>
    display(read(t, [], undefined, context.entry.posture))
      .bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const atEntry: IAutoMovieVector3 = hips(0);
  const down: IAutoMovieVector3 = hips(1.25);
  assert.ok(atEntry.y - down.y > body.measure.shank / 2);
  assert.ok(vclose(hips(1.375), down));
  assert.ok(vclose(hips(0), atEntry));
  assert.ok(vclose(hips(1.25), down));

  const noHold: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFloor.crawlDown(
    {
      ...context,
      params: { ...params, hold: 0 },
    },
  );
  assert.ok(nclose(noHold.end, 1.25));
  for (const request of [
    { ...params, toPalms: 0 },
    { ...params, settle: 0 },
  ]) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => AutoMovieMotionHumanFloor.crawlDown({ ...context, params: request }),
    );
    assert.equal(refusal?.kind, "parameter");
    assert.equal(refusal.axis, "palms");
  }
  const low: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanFloor.crawlDown({
        ...context,
        entry: { ...context.entry, base: { kind: "crouched" } },
      }),
  );
  assert.equal(low?.kind, "base");
  assert.equal(low.axis, "base");
}
