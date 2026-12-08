import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanMat, AutoMovieMotionHumanRefusal } from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

/** Seconds of agreement between an authored and a planned instant. */
const SECONDS: number = 1e-6;

/** The seconds of the named cue, or -1 when the plan lacks it. */
function at(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  return plan.events.find((event) => event.name === name)?.time ?? -1;
}

/**
 * Pin the mat exercise plans on the supported-stance planner.
 *
 * Scenarios:
 *
 * 1. Two push-ups from standing go down at `palms` and `plank`, lower and
 *    press at `bottom1`, `top1`, `bottom2`, `top2` a second apart, then step
 *    in and stand at `stood`, with the palms bearing until the stand and the
 *    feet through the end.
 * 2. A set that stays down ends at its last `top` in the front support with
 *    the palms still bearing.
 * 3. A plank goes down the same way, holds to `held` for its authored
 *    seconds and stands.
 * 4. A fractional or zero count and a zero hold refuse on their parameters.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each cue the mat rows publish, the descent, the repetitions, the hold, the rise and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public pushUp and plank templates with a stored body from a standing entry and inspects only the cue times, the end and the contact windows.
 * @evidence contracts/development/testing.md#independent-expectations Each stance's authored move is one second, so the cue times are the running sum of whole stances: three to go down, two a repetition, three to stand.
 */
describe("exercise mat template plan", () => {
  test("Two push-ups go down, repeat on a one-second cadence and stand", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const set: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanMat.pushUp(
      motionActionContext(body, { count: 2 }),
    );
    const cues: readonly [string, number][] = [
      ["palms", 1],
      ["plank", 3],
      ["bottom1", 4],
      ["top1", 5],
      ["bottom2", 6],
      ["top2", 7],
      ["stood", 10],
    ];
    for (const [name, second] of cues)
      assert.ok(nclose(at(set, name), second, SECONDS), `${name} at ${second} s`);
    assert.ok(nclose(set.end, 10, SECONDS), "the set ends standing at 10 s");
    assert.deepStrictEqual(set.yields, ["head"], "the working arms stay with the set");
    for (const hand of ["leftHand", "rightHand"] as const)
      assert.ok(set.contacts.some(({ part, end }) => part === hand && end < 1), `${hand} lets go before the end`);
    for (const foot of ["leftFoot", "rightFoot"] as const)
      assert.ok(set.contacts.some(({ part, end }) => part === foot && nclose(end, 1)), `${foot} bears through the end`);
  });

  test("A set that stays down ends in the front support", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const set: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanMat.pushUp(
      motionActionContext(body, { count: 1, stay: true }),
    );
    assert.ok(nclose(at(set, "top1"), 5, SECONDS) && nclose(set.end, 5, SECONDS), "the set ends at its last top");
    assert.strictEqual(at(set, "stood"), -1, "no stand follows");
    for (const part of ["leftHand", "rightHand", "leftFoot", "rightFoot"] as const)
      assert.ok(set.contacts.some((contact) => contact.part === part && nclose(contact.end, 1)), `${part} bears at the end`);
  });

  test("A plank holds its authored seconds and stands", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plank: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanMat.plank(
      motionActionContext(body, { hold: 4 }),
    );
    assert.ok(nclose(at(plank, "plank"), 3, SECONDS) &&
        nclose(at(plank, "held"), 7, SECONDS) &&
        nclose(at(plank, "stood"), 10, SECONDS) &&
        nclose(plank.end, 10, SECONDS), "down by 3 s, held to 7 s, standing at 10 s");
  });

  test("Invalid counts and holds refuse", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const count of [0, 1.5]) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        AutoMovieMotionHumanMat.pushUp(motionActionContext(body, { count })),
      );
      assert.deepStrictEqual([refusal?.kind, refusal?.axis], ["parameter", "count"], `count ${count} refuses`);
    }
    const still = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanMat.plank(motionActionContext(body, { hold: 0 })),
    );
    assert.deepStrictEqual([still?.kind, still?.axis], ["parameter", "hold"], "a zero hold refuses");
  });
});
