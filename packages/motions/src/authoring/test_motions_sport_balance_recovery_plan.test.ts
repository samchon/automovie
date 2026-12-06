import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanReaction,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Start the capture response at the scheduled disturbance cue.
 *
 * Scenarios:
 *
 * 1. A small disturbance keeps both entry contacts without adding a footfall.
 * 2. An admitted recovery step lands one step period after the cue.
 * 3. A disturbance outside capture reach and a recovery cut short refuse.
 */
export async function test_motions_sport_balance_recovery_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: AutoMovieMotionHumanReaction.IBalanceRecovery = {
    impulse: { x: 0, y: 0, z: 5 },
    wait: 0.2,
    recover: 2.8,
  };
  const context = motionActionContext(body, params, { offset: 7 });
  const absorbed: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanReaction.balanceRecovery(context);
  TestValidator.equals(
    "absorbed disturbance has no recovery footfall",
    absorbed.events.map(({ name }): string => name),
    ["disturbed"],
  );
  TestValidator.predicate(
    "the cue and stance keep their authored action timing",
    nclose(absorbed.events[0]!.time, 0.2) &&
      nclose(absorbed.end, 3) &&
      absorbed.decisive === "disturbed" &&
      absorbed.contacts.filter(({ kind }): boolean => kind === "plant").length === 2,
  );

  const beyond: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanReaction.balanceRecovery(
        motionActionContext(body, {
          ...params,
          impulse: { x: 0, y: 0, z: 1500 },
        }),
      ),
  );
  if (beyond?.kind !== "base" || beyond.axis !== "impulse" || beyond.feasible?.kind !== "range")
    throw new Error("Expected the capture limit on the impulse");
  const stepping: AutoMovieMotionHumanReaction.IBalanceRecovery = {
    ...params,
    impulse: { x: 0, y: 0, z: 0.7 * beyond.feasible.maximum! },
  };
  const recovered: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanReaction.balanceRecovery(
      motionActionContext(body, stepping),
    );
  const period: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "step.period",
  }).value;
  TestValidator.predicate(
    "the first capture is on the disturbance clock",
    nclose(
      recovered.events.find(({ name }): boolean => name === "capture1")!.time,
      0.2 + period,
    ),
  );
  const tooShort: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanReaction.balanceRecovery(
        motionActionContext(body, { ...stepping, recover: period - 1e-6 }),
      ),
  );
  TestValidator.equals(
    "short recovery",
    [tooShort?.kind, tooShort?.axis],
    ["parameter", "time"],
  );
}
