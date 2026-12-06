import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import { AutoMovieMotionHumanVariation } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pins the reaction delay, its seeded variation and its report.
 *
 * Scenarios:
 *
 * 1. Novice and elite share a visual delay. An omitted sense defaults to sight.
 * 2. Across 300 seeds the delays are bounded and right-skewed for each sense.
 * 3. The mean delay is shortest for hearing, then touch, then sight.
 * 4. Repeat and stimulus change the instance draw. Style alone stays fixed.
 * 5. A discipline overrides visual delay at its two specified skill endpoints.
 * 6. The report carries the measured delay and the touch band's citation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the skill independence, distribution, seed and instance behavior, discipline override and report.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public reaction result for each sense, over skill endpoints, seeds and occurrences.
 * @evidence contracts/development/testing.md#independent-expectations Derives the means from the cited studies and the bound from the coefficient of variation, style share and truncation. The test supplies the discipline's endpoint delays.
 */
export async function test_motions_authoring_variation_reaction(): Promise<void> {
  const subject: string = "a";
  const base: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
    { subject },
  );

  /** Vary proficiency and draw keys without rebuilding the standing entry. */
  function occurrence(
    p: number = 0,
    seed: string = "unit",
    instance: number = 1,
  ): IAutoMovieMotionHumanActionContext {
    return {
      ...base,
      skill: motionActionContext.skill(p, seed),
      random: motionActionContext.random(seed, subject, "wait", instance),
    };
  }

  const novice: IAutoMovieMotionHumanActionContext = occurrence(0, "s");
  const elite: IAutoMovieMotionHumanActionContext = occurrence(1, "s");
  const visual: number = AutoMovieMotionHumanVariation.reaction(novice, {
    sense: "seen",
  }).delay;
  TestValidator.predicate(
    "sight is the default and shares a delay across skill",
    nclose(
      AutoMovieMotionHumanVariation.reaction(elite, { sense: "seen" }).delay,
      visual,
      0,
    ) &&
      nclose(
        AutoMovieMotionHumanVariation.reaction(novice, {}).delay,
        visual,
        0,
      ),
  );

  const averageVisual: number = 0.213;
  const sigma: number = Math.sqrt(Math.log(1 + 0.207 ** 2));
  const z: number = 2 * (Math.sqrt(0.31) + Math.sqrt(0.69));
  const lower: number = Math.exp(-z * sigma - sigma ** 2 / 2);
  const upper: number = Math.exp(z * sigma - sigma ** 2 / 2);
  const occurrences: readonly IAutoMovieMotionHumanActionContext[] = Array.from(
    { length: 300 },
    (_: unknown, i: number): IAutoMovieMotionHumanActionContext =>
      occurrence(0, `seed-${i}`),
  );

  /** Compare the measured mean and median to the study and truncation bounds. */
  function meanDelay(sense: Sense, expected: number): number {
    const times: number[] = occurrences
      .map(
        (action: IAutoMovieMotionHumanActionContext): number =>
          AutoMovieMotionHumanVariation.reaction(action, { sense }).delay,
      )
      .sort((a: number, b: number): number => a - b);
    const low: number = expected * lower;
    const high: number = expected * upper;
    const mean: number =
      times.reduce((sum: number, time: number): number => sum + time, 0) /
      times.length;
    const middle: number = times.length / 2;
    const median: number = (times[middle - 1]! + times[middle]!) / 2;
    TestValidator.predicate(
      `${sense} delays are bounded, centred on their mean and right-skewed`,
      low > 0.1 &&
        times[0]! >= low - 1e-9 &&
        times[times.length - 1]! <= high + 1e-9 &&
        nclose(mean, expected, 0.05 * expected) &&
        median < mean,
    );
    return mean;
  }

  const heard: number = meanDelay(
    "heard",
    Math.round(213 * (284 / 331)) / 1000,
  );
  const touch: number = meanDelay(
    "touch",
    Math.round(213 * (271.3 / 292.8)) / 1000,
  );
  const seen: number = meanDelay("seen", averageVisual);
  TestValidator.predicate(
    "hearing answers first, then touch, then sight",
    heard < touch && touch < seen,
  );

  const first: number = AutoMovieMotionHumanVariation.reaction(
    occurrence(0, "r"),
    {},
  ).delay;
  const replay: number = AutoMovieMotionHumanVariation.reaction(
    occurrence(0, "r"),
    {},
  ).delay;
  const next: number = AutoMovieMotionHumanVariation.reaction(
    occurrence(0, "r", 2),
    {},
  ).delay;
  TestValidator.predicate(
    "the same occurrence replays and another draws again",
    nclose(first, replay, 0) && !nclose(first, next, 0),
  );

  const shared: IAutoMovieMotionHumanActionContext = occurrence(0, "w");
  const trait: IAutoMovieMotionHumanVariation.IDiscipline = {
    name: "trait",
    ranges: [],
    mechanisms: {
      reaction: {
        seen: {
          ...AutoMovieMotionHumanVariation.MECHANISMS.reaction.seen,
          style: 1,
        },
      },
    },
  };

  /** Read multiple stimuli and repeats on one occurrence. */
  function delay(props: IAutoMovieMotionHumanVariation.IReaction): number {
    return AutoMovieMotionHumanVariation.reaction(shared, props).delay;
  }

  const unnamed: number = delay({});
  const stroke: number = delay({ stimulus: "partner.stroke" });
  TestValidator.predicate(
    "repeat zero is the default and a second repeat draws again",
    nclose(unnamed, delay({ repeat: 0 }), 0) &&
      !nclose(unnamed, delay({ repeat: 1 }), 0) &&
      nclose(
        delay({ repeat: 1, discipline: trait }),
        delay({ repeat: 0, discipline: trait }),
        0,
      ),
  );
  TestValidator.predicate(
    "stimuli draw independently except for style alone",
    !nclose(stroke, delay({ stimulus: "give.release" }), 0) &&
      !nclose(stroke, unnamed, 0) &&
      nclose(
        delay({ stimulus: "partner.stroke", discipline: trait }),
        delay({ stimulus: "give.release", discipline: trait }),
        0,
      ),
  );

  const combat: IAutoMovieMotionHumanVariation.IDiscipline = {
    name: "combat",
    ranges: [],
    mechanisms: {
      reaction: {
        seen: {
          key: "combat.reaction",
          novice: 0.375,
          elite: 0.31,
          unit: "s",
          source: { type: "cited", citation: "a test discipline" },
          axis: "reaction",
        },
      },
    },
  };
  const firstSkill: IAutoMovieMotionHumanActionContext = occurrence();
  const lastSkill: IAutoMovieMotionHumanActionContext = occurrence(1);
  TestValidator.predicate(
    "a discipline replaces only its supplied band",
    nclose(
      AutoMovieMotionHumanVariation.reaction(firstSkill, { discipline: combat })
        .delay,
      0.375,
      0,
    ) &&
      nclose(
        AutoMovieMotionHumanVariation.reaction(
          { ...lastSkill, discipline: combat },
          {},
        ).delay,
        0.31,
        0,
      ) &&
      nclose(
        AutoMovieMotionHumanVariation.reaction(firstSkill, {
          sense: "heard",
          discipline: combat,
        }).delay,
        AutoMovieMotionHumanVariation.reaction(firstSkill, { sense: "heard" })
          .delay,
        0,
      ),
  );

  const read: IAutoMovieMotionHumanVariation.IReacted =
    AutoMovieMotionHumanVariation.reaction(lastSkill, { sense: "touch" });
  TestValidator.equals("the report entry", read.uses, [
    {
      key: "variation.reaction.touch",
      value: read.delay,
      source: {
        type: "cited",
        citation:
          "the seen band times 271.3 / 292.8 = 0.927, the tactile to visual single-stimulus simple reaction time of the same 18 subjects (Forster et al. 2002, Exp Brain Res 143:480, Table 1)",
      },
    },
  ]);
}

/** The senses with a generic reaction band. */
type Sense = keyof IAutoMovieMotionHumanVariation.IReactions;
