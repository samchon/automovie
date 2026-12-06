import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../test/src/features/internal/nclose";

/** A balanced half kneel preserves the knee bearing window and replays its rise. */
export async function test_motions_authoring_base_kneel_balance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanKneel.IParams = {
    kind: "one",
    knee: "right",
    hold: 0.2,
    rise: true,
    balance: { by: "hips", from: { event: "start" }, to: { event: "end" } },
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams> =
    { ...motionActionContext(body, params), settled: true };
  const motion = AutoMovieMotionHumanEveryday.kneel(context);
  const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const read = (t: number): IAutoMovieMotionHumanPosture =>
    evaluate(t, [], undefined, context.entry.posture);
  function time(name: string): number {
    const event = motion.events.find((item) => item.name === name);
    assert.ok(event, name);
    return event.time;
  }
  const landing: number = time("lowering");
  const contact: number = time("kneeContact");
  const release: number = time("kneeOff");
  const step: number = time("stepForward");
  const bearing = motion.contacts.find(
    ({ part, kind }) => part === "rightLowerLeg" && kind === "bear",
  );
  assert.ok(bearing);
  assert.equal(bearing.support.kind, "ground");
  assert.ok(nclose(bearing.start * motion.end, contact));
  assert.ok(nclose(bearing.end * motion.end, release));

  const held: number = (contact + release) / 2;
  assert.ok(read(landing).root.y > read(held).root.y);
  assert.ok(read(step).root.y > read(held).root.y);
  const times: readonly number[] = [
    0,
    landing,
    contact,
    held,
    release,
    step,
    motion.end,
  ];
  const forward = times.map(read);
  for (const i of [6, 2, 4, 0, 5, 1, 3, 6])
    assert.deepEqual(read(times[i]!), forward[i]);
}
