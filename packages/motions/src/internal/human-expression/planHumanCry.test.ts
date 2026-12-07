import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { captureRefusal } from "../../../../../test/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planHumanCry } from "./planHumanCry";

/**
 * The documented staging: the right palm covers the cheek from `cover` to
 * `release`, a 4 s hold that carries eight sobs, and the cuts to `stand` and
 * `gesture` open at `release`.
 */
describe("planHumanCry", () => {
  test("holds the cover for 4 s and spreads eight sobs evenly inside it", async () => {
    const plan: IAutoMovieMotionHumanPrepared = await cry();
    const cover: number = time(plan, "cover");
    const release: number = time(plan, "release");
    assert.equal(plan.decisive, "cover");
    assert.ok(nclose(release - cover, 4));
    const sobs: number[] = plan.events
      .filter(({ name }): boolean => /^sob\d+$/.test(name))
      .map(({ time }): number => time);
    assert.equal(sobs.length, 8);
    for (const at of sobs) assert.ok(cover < at && at < release);
    // Seeded cycle variation scatters sob peaks inside the 4 s hold around the 0.5 s mean.
    for (let n = 1; n < sobs.length; n++) {
      const gap: number = sobs[n]! - sobs[n - 1]!;
      assert.ok(gap > 0.35 && gap < 0.65, `sob gap ${n}: ${gap}`);
    }
  });

  test("lays the right hand on the right cheek over the hold and cuts away from the release", async () => {
    const plan: IAutoMovieMotionHumanPrepared = await cry();
    const hand: IAutoMovieMotionHumanPreparedContact | undefined = plan.contacts.find(
      ({ part }): boolean => part === "rightHand",
    );
    assert.ok(hand);
    assert.ok(nclose(hand.start * plan.end, time(plan, "cover")));
    assert.ok(nclose(hand.end * plan.end, time(plan, "release")));
    assert.equal(plan.interrupts.stand?.[0]?.window.start, "release");
    assert.equal(plan.interrupts.gesture?.[0]?.window.start, "release");
  });

  test("refuses a right hand occupied at entry", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => planHumanCry(motionActionContext(body, {}, { holds: { right: "bag" } })),
    );
    assert.equal(refusal?.kind, "affordance");
    assert.equal(refusal?.axis, "hand");
  });
});

async function cry(): Promise<IAutoMovieMotionHumanPrepared> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  return planHumanCry(motionActionContext(body, {}));
}

function time(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const event: { time: number } | undefined = plan.events.find(
    (item): boolean => item.name === name,
  );
  assert.ok(event, name);
  return event.time;
}
