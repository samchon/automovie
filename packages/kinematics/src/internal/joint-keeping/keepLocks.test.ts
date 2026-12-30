import type {
  IAutoMovieResolvedPose,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { cutSpans } from "../span-correcting/cutSpans";
import { solveSecond } from "../target-solving/solveSecond";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { holdLocks } from "./holdLocks";

const { angle } = TRIAL_SETTING.tolerance;
const LOCK: IAutoMovieStagingStatement = {
  type: "lock", id: "jams", during: spanOf(atMoment("half"), atMoment("late")),
  coordinates: [{ body: "arm", of: "h0", axis: "turn" }],
};

/** An arm whose first hinge a base leads from 0 to 40 degrees in four seconds. It jams from 2 s to 3 s. */
const stage = (more: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "jams", end: atMoment("end"),
  bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0), {}, true)],
  statements: [
    momentAt("begin", 0), momentAt("half", 2), momentAt("late", 3), momentAt("end", 4),
    baseOf("goes", "arm", spanOf(atMoment("begin"), atMoment("end")), [
      { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: 0 }] },
      { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: 40 }] },
    ]),
    ...more,
  ],
});

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};
const begin = (timed: ITimed): IMovement => ({ ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] });
const poseAt = ({ passes, staging }: ITimed, pieces: IMovement["pieces"], second: number): IAutoMovieResolvedPose.IBody =>
  valueOf(readPose({ passes, staging, pieces, bodies: [0], second, side: "left" })).bodies[0]!;

describe("A lock in a movement", (): void => {
  test("the coordinate stands at the value that its base has led it to, however often it is played", (): void => {
    const free: number = withTimed(stage([]), (timed) => poseAt(timed, begin(timed).pieces, 2).values[0]!);
    withTimed(stage([LOCK]), (timed) => {
      const laid: IMovement = begin(timed);
      const again: IMovement = valueOf(playMovement(timed, laid));
      for (const { pieces } of [laid, again, valueOf(playMovement(timed, again))]) {
        for (const second of [2, 2.5, 3]) near(poseAt(timed, pieces, second).values[0]!, free, angle, `the hinge at ${second} s`);
        near(poseAt(timed, pieces, 4).values[0]!, 40, angle, "the hinge where the base has it next");
      }
    });
  });

  test("a pose that is solved within it leaves the coordinate where it stands", (): void => {
    withTimed(stage([LOCK]), (timed) => {
      const { pieces } = begin(timed);
      const { value } = holdLocks(timed, pieces)[0]!;
      const solve = (second: number): ISolvedKnot => valueOf(solveSecond(timed, {
        unit: `test/${second}`, second, pieces, open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }], stated: () => true, solved: [],
        // A pose from which another value of the hinge would be nearer.
        near: { bodies: [{ ...poseAt(timed, pieces, second), values: Float64Array.of(5, 0) }] },
      }));
      assert.deepEqual([solve(2.5).pose.bodies[0]!.values[0], solve(2.5).pose.bodies[0]!.rates![0]], [value, 0]);
      assert.equal(solve(3.5).pose.bodies[0]!.values[0], 5);
    });
  });

  test("a span solves the second at which it begins, and one inside of it does not move the coordinate", (): void => {
    const contact = meetAt("contact", spanOf(atMoment("begin"), atMoment("end")), TRIAL_WORLD, onBody("arm", "tip"));
    withTimed(stage([LOCK, contact]), (timed) => {
      const statement = timed.staging.statements.findIndex((one) => one.statement.id === contact.id);
      assert.ok(statement >= 0);
      const locked = holdLocks(timed, begin(timed).pieces);
      const cut = (start: number, end: number) => cutSpans({ ...timed, steps: [{ ...timed.steps[0]!, stretches: [{ ...timed.steps[0]!.stretches[0]!, body: 0, from: 0, to: 1 }] }] }, 0, {
        spans: [{
          interval: { start, end }, violated: { start, end }, violations: Int32Array.of(0), worst: end,
          seconds: Float64Array.of(end), statements: Int32Array.of(statement),
          unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
        }],
        violations: [{
          statement, worst: end, interval: { start, end }, bodies: Int32Array.of(0),
          of: { type: "statement", statement: timed.staging.statements[statement]!.address },
          remains: { value: 0.02, unit: "m" },
        }],
        untested: [], answers: { requirements: [], supports: [], clearances: [] },
      }, locked).map(({ seconds, unknowns }) => [Array.from(seconds), Array.from(unknowns[0]!.coordinates)]);
      assert.deepEqual(cut(1, 2.5), [[[2, 2.5], [0, 1]]]);
      assert.deepEqual(cut(2.25, 2.75), [[[2.75], [1]]]);
    });
  });
});
