import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/** Rounding of a few products of seconds, seconds. */
const ROUNDING: number = 1e-9;

/** How far a landed ankle may sit from its tread's height, metres. */
const LANDING: number = 0.001;

/**
 * The hip height the stair cadence is stated at, metres: Winter's
 * greater-trochanter height, 0.530 of stature, of the 175.3 cm mean adult US
 * male (Fryar et al. 2021), about 0.93 m.
 */
const REFERENCE_HIP: number = 0.53 * 1.753;

/**
 * `AutoMovieMotionHumanStep.climbing` times a flight of stairs in closed form,
 * and `AutoMovieMotionHumanStep.climb` steps it: every step's toe-off and
 * tread contact at their even shares of the climb, each foot free of its plant
 * while it swings, and both feet on the last tread at the end.
 *
 * Scenarios:
 *
 * 1. Over every stored body, four treads take five steps step over step and
 *    eight step by step, each `60 / 90 x sqrt(hip / 0.929)` seconds (90 steps a
 *    minute, Mian et al. 2007, scaled by dynamic similarity), and the settle is
 *    the `stairs.settle` default's 0.3 of a step.
 * 2. An act of the climb and its settle on the entry stance: the events
 *    `toeOff<n>` and `treadContact<n>` follow one another in order, each step
 *    within a quarter of its even fifth of the climb (a trained performer's
 *    step-to-step scatter), the last landing at `arrived`.
 * 3. Each foot's plant windows leave out the middle of every swing it makes,
 *    the entry stance's whole-act plants giving way to the climb's.
 * 4. At the end both ankles stand four 0.17 m risers above where they began,
 *    within 1 mm.
 * 5. The same act planned twice gives the same posture at the middle of the
 *    climb.
 * 6. Another seed times the steps otherwise, and planning it again replays the
 *    same step times.
 * 7. A 0.4 hip-height riser is refused on `riser` under either seed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the flight, the closed-form timing and the bounds with their sources.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the climb through the public Step and Authoring owners and reads the composed plan's events, contacts and postures.
 * @evidence contracts/development/testing.md#independent-expectations Step counts follow from the patterns, seconds from the cited cadence and the hip height, and the landed height from the authored risers.
 */
export async function test_motions_authoring_step_climb(): Promise<void> {
  // 1. The closed-form timing over every body.
  for (const name of humanFixture.NAMES) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const period: number =
      (60 / 90) * Math.sqrt(body.measure.hipHeight / REFERENCE_HIP);
    const over: IAutoMovieMotionHumanStep.IClimbed =
      AutoMovieMotionHumanStep.climbing(context, { count: 4 });
    const by: IAutoMovieMotionHumanStep.IClimbed =
      AutoMovieMotionHumanStep.climbing(context, {
        count: 4,
        pattern: "stepByStep",
      });
    TestValidator.predicate(
      `${name}: the steps and their seconds`,
      over.steps === 5 &&
        by.steps === 8 &&
        nclose(over.duration, 5 * period, ROUNDING) &&
        nclose(by.duration, 8 * period, ROUNDING) &&
        nclose(over.settle, 0.3 * period, ROUNDING),
    );
  }

  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanClimbStairs.IParams = {
    count: 4,
    riser: 0.17,
    tread: 0.28,
  };
  const plan = climbed(body, params);

  // 2. The steps' events in order, each step near its even share of the
  // climb, the last landing at the arrival.
  const climb: number = eventTime(plan.events, "arrived");
  let landed: number = 0;
  for (let n: number = 1; n <= 5; ++n) {
    const off: number = eventTime(plan.events, `toeOff${n}`);
    const on: number = eventTime(plan.events, `treadContact${n}`);
    TestValidator.predicate(
      `step ${n} lifts before it lands, within a quarter of its even share`,
      landed < off &&
        off < on &&
        Math.abs(on - landed - climb / 5) <= 0.25 * (climb / 5),
    );
    landed = on;
  }
  TestValidator.predicate(
    "the last step lands at the arrival",
    nclose(landed, climb, 1e-6),
  );

  // 3. No plant under a swinging foot. Step over step from the right: the
  // right foot takes steps 1, 3 and 5, the left 2 and 4.
  const sides: readonly ("left" | "right")[] = [
    "right",
    "left",
    "right",
    "left",
    "right",
  ];
  sides.forEach((side: "left" | "right", j: number): void => {
    const middle: number =
      (eventTime(plan.events, `toeOff${j + 1}`) +
        eventTime(plan.events, `treadContact${j + 1}`)) /
      2;
    TestValidator.predicate(
      `the ${side} foot bears nothing in the middle of step ${j + 1}`,
      !plan.contacts.some(
        (c: IAutoMovieMotionHumanPreparedContact): boolean =>
          c.part === `${side}Foot` &&
          c.kind === "plant" &&
          c.start * plan.end <= middle &&
          middle <= c.end * plan.end,
      ),
    );
  });

  // 4. Both feet on the last tread.
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const demand = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
  const start = demand.map(display(plan.posture(0)));
  const end = demand.map(display(plan.posture((climb + plan.end) / 2)));
  for (const foot of ["leftFoot", "rightFoot"] as const) {
    const i = AutoMovieEngineBoneIndex[foot];
    TestValidator.predicate(
      `the ${foot} ends four risers up`,
      nclose(
        end[i]!.worldPosition.y - start[i]!.worldPosition.y,
        4 * 0.17,
        LANDING,
      ),
    );
  }

  // 5. Determinism.
  const again = climbed(body, params);
  TestValidator.equals(
    "the same act gives the same posture",
    again.posture(climb / 2),
    plan.posture(climb / 2),
  );

  // 6. Another seed times the steps otherwise, and replays itself.
  const toeOffs = (p: ReturnType<typeof climbed>): number[] =>
    [1, 2, 3, 4, 5].map((n: number): number =>
      eventTime(p.events, `toeOff${n}`),
    );
  const other = climbed(body, params, "other");
  TestValidator.predicate(
    "another seed times the steps otherwise",
    toeOffs(other).some(
      (t: number, j: number): boolean => Math.abs(t - toeOffs(plan)[j]!) > 1e-6,
    ),
  );
  TestValidator.equals(
    "the same seed replays its step times",
    toeOffs(climbed(body, params, "other")),
    toeOffs(other),
  );

  // 7. A riser the body cannot climb, whatever the seed.
  for (const seed of ["unit", "other"])
    try {
      climbed(body, { count: 2, riser: 0.4 * body.measure.hipHeight }, seed);
      TestValidator.predicate(`a steep riser is refused (${seed})`, false);
    } catch (error: unknown) {
      TestValidator.predicate(
        `a steep riser is refused on riser (${seed})`,
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "riser",
      );
    }
}

/*
 * A climb and its settle composed on the entry stance.
 */
function climbed(
  body: IAutoMovieMotionHumanBody,
  params: IAutoMovieMotionHumanClimbStairs.IParams,
  seed: string = "unit",
) {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    params,
    { seed },
  );
  const timed: IAutoMovieMotionHumanStep.IClimbed =
    AutoMovieMotionHumanStep.climbing(context, params);
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "climb" | "arrived" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "climb", length: timed.duration, event: false },
      { name: "arrived", length: timed.settle },
    ],
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanStep.climb(context, {
        ...params,
        phases,
        end: "arrived",
      }),
    ],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  return {
    events: motion.events,
    end: motion.end,
    contacts: motion.contacts,
    posture: (time: number) => read(time, [], undefined, context.entry.posture),
  };
}

/*
 * The share of the act an event names.
 */
function eventTime(events: readonly IAutoMovieMotionEvent[], name: string): number {
  const event: IAutoMovieMotionEvent | undefined = events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  if (event === undefined) throw new Error(`no event ${name}`);
  return event.time;
}
