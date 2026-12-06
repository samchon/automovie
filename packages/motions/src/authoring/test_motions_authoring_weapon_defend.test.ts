import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefenceOutcome,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieRandom,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanWeapon,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/** A random stream reading its floats from a table, by index. */
function table(floats: readonly number[]): IAutoMovieRandom {
  const random: IAutoMovieRandom = {
    seed: "table",
    block: (): [number, number, number, number] => [0, 0, 0, 0],
    uint32: (): number => 0,
    float: (index: number): number => floats[index] ?? 0.5,
    stream: (): IAutoMovieRandom => random,
  };
  return random;
}

/** A 0.4 s attack telegraphed half way, met by a 0.2 s defence. */
const DEFEND: IAutoMovieMotionHumanWeapon.IDefend = {
  attack: { launch: 0, hit: 0.4, telegraph: 0.5, stretch: [0.5, 2] },
  movement: 0.2,
};

/**
 * The weapon owner decides a defence from the two performers' timing: in time
 * with a margin to spare, late within half the defence's movement, failed
 * beyond; unforced it is whatever the defender's draws give; forced, the start
 * is drawn strictly inside both the outcome's band and the defender's
 * plausible band, stretching the attack toward it, and an outcome no allowed
 * stretch makes plausible is refused.
 *
 * Scenarios:
 *
 * 1. Positive, slightly negative and substantially negative margins are in
 *    time, late and failed, respectively. At zero the outcome is in time, and
 *    at minus half the movement it fails.
 * 2. A novice's reaction law is 0.335, 0.06 and 0.04 s, banded at `mu - 2.326
 *    sigma` and `mu + 2.326 sigma + tau ln 100`; its anticipation lead is 0 to
 *    0.03 s. A reaction drawn far beyond either edge is held at that edge.
 * 3. Unforced, `defend`'s margin is the hit less the start and the movement,
 *    classified, at no stretch; the same context decides the same twice.
 * 4. Forced to each outcome, the decision is that outcome, its reaction and lead
 *    inside the defender's bands.
 * 5. Forced in time against an attack that lands at once and may not stretch,
 *    it is refused on `outcome` with the outcomes it can reach; a contact not
 *    after the launch is refused on `attack.hit`, a movement of 0 on
 *    `movement`, a telegraph of 2 on `attack.telegraph`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the margins, the bands, the reaction law's values and each refusal's axis.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the owner's defend with fixed streams for the boundary and reaction witnesses and a seeded performer for unforced replay.
 * @evidence contracts/development/testing.md#independent-expectations The band edges are 0 and minus half the movement; the reaction band is the ex-Gaussian's normal quantiles and the exponential's 99 % point, computed here by hand.
 */
export async function test_motions_authoring_weapon_defend(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const novice: IAutoMovieMotionHumanActionContext = {
    ...context,
    skill: motionActionContext.skill(0, "weapon-defend"),
    random: () => table([0.5, 0.25, 0, 0]),
  };
  // Cancel the fixed 0.335 s reaction against launch. The binary fractions
  // make both boundary margins exact and expose changes in inclusivity.
  const margins: readonly [number, number, IAutoMovieMotionHumanDefenceOutcome.Outcome][] = [
    [0.375, 0.125, "inTime"],
    [0.25, 0, "inTime"],
    [0.1875, -0.0625, "late"],
    [0.125, -0.125, "fail"],
    [0.0625, -0.1875, "fail"],
  ];
  for (const [hit, margin, outcome] of margins) {
    const decision = AutoMovieMotionHumanWeapon.defend(novice, {
      attack: { launch: -0.335, hit, telegraph: 0.5 },
      movement: 0.25,
    });
    TestValidator.predicate(
      `the ${margin} s margin is ${outcome}`,
      nclose(decision.margin, margin, 1e-12) && decision.outcome === outcome,
    );
  }

  // Box-Muller produces zero at a quarter turn and +1 for exp(-1/2) at zero
  // turn. An exponential draw at 1 - exp(-1) gives exactly one time constant.
  const low: number = 0.335 - 2.326 * 0.06;
  const high: number = 0.335 + 2.326 * 0.06 + 0.04 * Math.log(100);
  const draws: readonly [readonly number[], number, number][] = [
    [[0.5, 0.25, 0, 0], 0.335, 0],
    [[Math.exp(-0.5), 0, 0, 0.5], 0.395, 0.015],
    [[0.5, 0.25, 1 - Math.exp(-1), 0], 0.375, 0],
    [[0.5, 0.25, 1 - 1e-12, 1 - 1e-12], high, 0.03],
    [[1e-12, 0.5, 0, 0], low, 0],
  ];
  for (const [floats, reaction, lead] of draws) {
    const decision = AutoMovieMotionHumanWeapon.defend(
      { ...novice, random: () => table(floats) },
      DEFEND,
    );
    TestValidator.predicate(
      `the novice draws ${reaction} s reaction and ${lead} s lead`,
      nclose(decision.reaction, reaction, 1e-12) &&
        nclose(decision.lead, lead, 1e-12) &&
        nclose(decision.start, reaction - 0.5 * lead, 1e-12),
    );
  }
  // 3. Unforced, on a performer's context.
  const free: IAutoMovieMotionHumanDefenceOutcome.IDecision =
    AutoMovieMotionHumanWeapon.defend(context, DEFEND);
  TestValidator.predicate(
    "unforced",
    nclose(free.margin, 0.4 - (free.start + 0.2), 1e-12) &&
      free.outcome === (free.margin >= 0 ? "inTime" : free.margin > -0.1 ? "late" : "fail") &&
      free.stretch === 1 &&
      JSON.stringify(AutoMovieMotionHumanWeapon.defend(context, DEFEND)) ===
        JSON.stringify(free),
  );

  // 4. Forced.
  for (const outcome of ["inTime", "late", "fail"] as const) {
    const forced: IAutoMovieMotionHumanDefenceOutcome.IDecision =
      AutoMovieMotionHumanWeapon.defend(novice, { ...DEFEND, forced: outcome });
    TestValidator.predicate(
      `forced ${outcome}`,
      forced.outcome === outcome &&
        forced.reaction >= low - 1e-12 &&
        forced.reaction <= high + 1e-12 &&
        forced.lead >= -1e-12 &&
        forced.lead <= 0.03 + 1e-12,
    );
  }

  // 5. Refusals.
  const implausible: IAutoMovieMotionHumanRefusal | null = refusal(() =>
    AutoMovieMotionHumanWeapon.defend(context, {
      attack: { launch: 0, hit: 0.01, telegraph: 0.5, stretch: [1, 1] },
      movement: 0.2,
      forced: "inTime",
    }),
  );
  TestValidator.predicate(
    "an implausible forced outcome is refused with the reachable ones",
    implausible !== null &&
      implausible.kind === "parameter" &&
      implausible.axis === "outcome" &&
      implausible.feasible?.kind === "alternatives",
  );
  const cases: readonly [string, IAutoMovieMotionHumanWeapon.IDefend][] = [
    ["attack.hit", { ...DEFEND, attack: { ...DEFEND.attack, hit: 0 } }],
    ["movement", { ...DEFEND, movement: 0 }],
    [
      "attack.telegraph",
      { ...DEFEND, attack: { ...DEFEND.attack, telegraph: 2 } },
    ],
  ];
  for (const [axis, props] of cases) {
    const found: IAutoMovieMotionHumanRefusal | null = refusal(() =>
      AutoMovieMotionHumanWeapon.defend(context, props),
    );
    TestValidator.predicate(
      `a defence is refused on ${axis}`,
      found !== null && found.kind === "parameter" && found.axis === axis,
    );
  }
}

/*
 * The refusal a call throws, or null when it returns.
 */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}
