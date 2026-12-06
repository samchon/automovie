import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionPhasesCycleSpan,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A cycle span locks a phase to an entity's published cycle: it lasts until
 * the cycle, having reached its opening share, reaches its closing one, the
 * manner never varies it, and spans laid end to end stay on the cycle's
 * shares.
 *
 * Scenarios, beside a horse whose stride turns every 0.8 s with phase 0.1 at
 * film second 0, for an action starting at film second 0.3 (stride phase
 * 0.475):
 *
 * 1. A sequence of `rise` (shares 0.5 to 1) and `sit` (1 to 1.5) gives `rise`
 *    (1 - 0.475) * 0.8 = 0.42 s and `sit` 0.4 s: `sit` opens at film second
 *    0.72, where the stride's phase is 0, and the action ends where it is
 *    0.5.
 * 2. For a novice at half pace and an elite at double pace, a moving 0.5 s
 *    `lead` becomes 1 s and 0.25 s. `rise` and `sit` still close at the next
 *    eligible stride phases 0 and 0.5.
 * 3. A span closing at or before it opens is refused on
 *    `phases[0].length.end`; a context reading no entity, and a horse with no
 *    `canter` cycle, are refused as `participant` on `phases[0].length`.
 * 4. A cycle halted at the action's start, whose phase stays and whose period
 *    is unbounded, never reaches the closing share and is refused as
 *    `participant` on `phases[0].length`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the span's length, the lock under the manner and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Builds phases from a context whose entity reader publishes a constant-period cycle, and reads their instants and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The lengths are the share differences times the 0.8 s period, from the stride phase at the action's start computed by hand.
 */
export async function test_motions_authoring_phases_cycle(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const stride: IAutoMovieMotionCycle = {
    name: "stride",
    phase: (seconds: number): number => {
      const turn: number = turns(seconds);
      return turn - Math.floor(turn);
    },
    count: (seconds: number): number => Math.floor(turns(seconds)),
    period: (): number => PERIOD,
    footfalls: (): readonly IAutoMovieMotionCycle.IFootfall[] => [],
  };
  // A stride halted for good at the action's start: its phase stays and its
  // period is unbounded, so it never reaches another share.
  const haltPhase: number = stride.phase(START);
  const haltCount: number = stride.count(START);
  const halt: IAutoMovieMotionCycle = {
    name: "halt",
    phase: (): number => haltPhase,
    count: (): number => haltCount,
    period: (): number => Number.POSITIVE_INFINITY,
    footfalls: (): readonly IAutoMovieMotionCycle.IFootfall[] => [],
  };
  const rest: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const frame = (): IAutoMovieRigidTransform => rest;
  const reader: IAutoMovieMotionEntityReader = {
    entity: "horse",
    root: frame,
    link: () => frame,
    site: () => frame,
    segment: () => frame,
    rate: () => () => null,
    cycle: (name: string): IAutoMovieMotionCycle | undefined =>
      name === "stride" ? stride : name === "halt" ? halt : undefined,
    instant: () => undefined,
    claims: () => [],
    restsThrough: () => false,
  };
  const aloneContext: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { offset: START },
  );
  const context: IAutoMovieMotionHumanActionContext = {
    ...aloneContext,
    entity: (name: string): IAutoMovieMotionEntityReader => {
      TestValidator.equals("cycle owner", name, "horse");
      return reader;
    },
  };
  const span = (
    start: number,
    end: number,
    cycle: string = "stride",
  ): IAutoMovieMotionPhasesCycleSpan => ({
    type: "cycle",
    entity: "horse",
    cycle,
    start,
    end,
  });
  // Whether the stride is at a share at an action second, across its wrap.
  const on = (seconds: number, share: number): boolean => {
    const gap: number = (((stride.phase(START + seconds) - share) % 1) + 1) % 1;
    return Math.min(gap, 1 - gap) < 1e-9;
  };

  const locked = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "rise", length: span(0.5, 1) },
      { name: "sit", length: span(1, 1.5) },
    ],
  });
  TestValidator.predicate(
    "the spans last until the stride reaches their closing shares",
    nclose(locked.time("sit"), (1 - 0.475) * PERIOD) &&
      nclose(locked.end - locked.time("sit"), 0.5 * PERIOD) &&
      on(locked.time("sit"), 0) &&
      on(locked.end, 0.5),
  );

  // At film seconds 1.3 and 0.55 the next opening turns are 2.5 and 1.5.
  for (const [level, proficiency, pace, closingTurn] of [
    ["novice", 0, 0.5, 3],
    ["elite", 1, 2, 2],
  ] as const) {
    const led = AutoMovieMotionHumanPhases.sequence(
      { ...context, skill: motionActionContext.skill(proficiency, "unit") },
      {
        manner: { pace },
        phases: [
          { name: "lead", length: 0.5 },
          { name: "rise", length: span(0.5, 1) },
          { name: "sit", length: span(1, 1.5) },
        ],
      },
    );
    TestValidator.predicate(
      `${level} at pace ${pace}: the spans close on the stride's shares`,
      nclose(led.time("rise"), 0.5 / pace) &&
        nclose(led.time("sit"), (closingTurn - OFFSET) * PERIOD - START) &&
        on(led.time("sit"), 0) &&
        on(led.end, 0.5) &&
        nclose(led.end - led.time("sit"), 0.5 * PERIOD),
    );
  }

  const refusal = (
    run: () => unknown,
  ): IAutoMovieMotionHumanRefusal | null =>
    captureRefusal(AutoMovieMotionHumanRefusal, run);
  const reversed = refusal(() =>
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "rise", length: span(0.5, 0.5) }],
    }),
  );
  const alone = refusal(() =>
    AutoMovieMotionHumanPhases.sequence(aloneContext, {
      phases: [{ name: "rise", length: span(0, 0.5) }],
    }),
  );
  const missing = refusal(() =>
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "rise", length: span(0, 0.5, "canter") }],
    }),
  );
  const halted = refusal(() =>
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "rise", length: span(0.5, 1, "halt") }],
    }),
  );
  TestValidator.predicate(
    "a span that does not close after it opens, an unreadable cycle and a halted one are refused",
    reversed?.kind === "parameter" &&
      reversed.axis === "phases[0].length.end" &&
      alone?.kind === "participant" &&
      alone.axis === "phases[0].length" &&
      missing?.kind === "participant" &&
      missing.axis === "phases[0].length" &&
      halted?.kind === "participant" &&
      halted.axis === "phases[0].length",
  );
}
/** The horse's stride period, seconds, and its phase at film second 0. */
const PERIOD: number = 0.8;

const OFFSET: number = 0.1;

/** The action's film start, seconds. */
const START: number = 0.3;

/*
 * The horse's unwrapped stride turns at a film second.
 */
function turns(seconds: number): number {
  return OFFSET + seconds / PERIOD;
}
