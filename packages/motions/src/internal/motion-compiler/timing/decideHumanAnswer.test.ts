import { AutoMovieCoreRandom } from "@automovie/core";
import type { IAutoMovieMotionHumanDefenceOutcome } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAnswerDecision } from "./IHumanAnswerDecision";
import type { IHumanAnswerTiming } from "./IHumanAnswerTiming";
import { decideHumanAnswer } from "./decideHumanAnswer";

const SEEDS: readonly string[] = Array.from({ length: 24 }, (_, i) => `answer-${i}`);

/** A strike launched at 1 s that lands at 1.6 s, half of it shown beforehand. */
const STRIKE: IHumanAnswerTiming = {
  launch: 1,
  hit: 1.6,
  telegraph: 0.5,
  movement: 0.2,
  earliest: 0,
  reaction: 0.32,
  reactions: [0.2, 0.55],
  leads: [0.02, 0.12],
};

function decided(
  timing: IHumanAnswerTiming,
  seed: string,
): IHumanAnswerDecision.ISuccess {
  const decision: IHumanAnswerDecision = decideHumanAnswer(
    timing,
    AutoMovieCoreRandom.createRandom(seed),
  );
  assert.ok(decision.success);
  return decision;
}

test("answers one reaction after the launch, less what the preparation showed", () => {
  for (const seed of SEEDS) {
    const { start, lead } = decided(STRIKE, seed);
    assert.ok(lead >= 0.02 && lead <= 0.12);
    assert.ok(Math.abs(start - (1.32 - lead * 0.5)) < 1e-12);
    assert.equal(decided({ ...STRIKE, telegraph: 0 }, seed).start, 1.32);
  }
});

test("meets a stated outcome with a reaction and a lead the skill allows", () => {
  const instants: Record<IAutoMovieMotionHumanDefenceOutcome.Outcome, (margin: number) => boolean> = {
    inTime: (margin) => margin >= 0,
    late: (margin) => margin < 0 && margin > -0.1,
    fail: (margin) => margin <= -0.1,
  };
  for (const outcome of ["inTime", "late", "fail"] as const)
    for (const telegraph of [0, 0.5, 1])
      for (const seed of SEEDS) {
        const { start, reaction, lead } = decided(
          { ...STRIKE, telegraph, outcome },
          seed,
        );
        assert.ok(instants[outcome](1.6 - start - 0.2), `${outcome} starts at ${start} s`);
        assert.ok(reaction >= 0.2 && reaction <= 0.55);
        assert.ok(lead >= 0.02 && lead <= 0.12);
        assert.ok(Math.abs(start - (1 + reaction - lead * telegraph)) < 1e-12);
      }
});

test("names the outcomes that a strike too fast to answer still allows", () => {
  const decision: IHumanAnswerDecision = decideHumanAnswer(
    { ...STRIKE, hit: 1.05, outcome: "inTime" },
    AutoMovieCoreRandom.createRandom("fast"),
  );
  assert.ok(!decision.success);
  assert.deepEqual(decision.reachable, ["fail"]);
});

test("never starts before the performer is free", () => {
  // Free after the slowest reaction, the answer ends 0.05 s past the contact.
  const busy: IHumanAnswerTiming = { ...STRIKE, earliest: 1.6, hit: 1.75 };
  for (const seed of SEEDS) {
    assert.equal(decided(busy, seed).start, 1.6);
    assert.equal(decided({ ...busy, outcome: "late" }, seed).start, 1.6);
  }
  const early: IHumanAnswerDecision = decideHumanAnswer(
    { ...busy, outcome: "inTime" },
    AutoMovieCoreRandom.createRandom("busy"),
  );
  assert.ok(!early.success);
  assert.deepEqual(early.reachable, ["late"]);
});
