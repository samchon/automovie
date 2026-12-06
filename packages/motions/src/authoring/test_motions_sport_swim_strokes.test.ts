import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Surface swim commands preserve crawl coordination, breathing and tread cues.
 *
 * Scenarios:
 *
 * 1. Two crawl cycles of 1.4 s put the right entry at 1.4 s, the first
 *    breath at 1.12 s and relaxation at 2.8 s.
 * 2. At both sequencing endpoints, the left entry uses the propulsive
 *    phase minus the measured coordination index.
 * 3. Three tread cycles of 1 s place the third cue at 2 s and end at 3 s.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the crawl coordination endpoints, breathing cue and tread clock.
 * @evidence contracts/development/testing.md#behavioral-verification Measures and prepares the two-cycle crawls and three-cycle tread through the public base commands.
 * @evidence contracts/development/testing.md#independent-expectations At period 1.4, breathing share 0.8 gives 1.12 s. The 0.465 propulsive share minus the coordination index gives the left entry share. A third one-second tread cycle begins at 2 s.
 */
export async function test_motions_sport_swim_strokes(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: {
        root: { x: 0, y: 0.8, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: body.relaxed,
        limbs: {},
      },
      base: { kind: "immersed" },
      supports: [],
    },
  );

  for (const [sequencing, index] of [
    [0, -0.0607],
    [1, -0.0176],
  ] as const) {
    check(
      {
        ...context,
        skill: { ...context.skill, axes: { ...context.skill.axes, sequencing } },
      },
      { stroke: "frontCrawl", water: 0.8, cycles: 2 },
      2.8,
      [
        ["entryRight2", 1.4],
        ["entryLeft1", (0.465 - index) * 1.4],
        ["breath1", 1.12],
        ["relax", 2.8],
      ],
      index,
    );
  }
  check(context, { stroke: "treadWater", water: 0.8, cycles: 3 }, 3, [
    ["cycle3", 2],
    ["relax", 3],
  ]);
}

function check(
  context: IAutoMovieMotionHumanActionContext,
  request: IAutoMovieMotionHumanBase.IMeasureSwim,
  duration: number,
  cues: readonly (readonly [string, number])[],
  index?: number,
): void {
  const measured: IAutoMovieMotionHumanBase.ISwimMeasure =
    AutoMovieMotionHumanBase.measureSwim(context, request);
  TestValidator.predicate(
    `${request.stroke} retains its authored cadence`,
    measured.success &&
      measured.cycles === request.cycles &&
      nclose(measured.duration, duration, 1e-12),
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "swimming", length: duration, fixed: true }],
    });
  const swim: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.swim(
    context,
    { ...request, phases, start: "swimming", end: "end" },
  );
  for (const [name, second] of cues) {
    const cue = swim.events.find((event) => event.name === name);
    TestValidator.predicate(
      `${request.stroke} ${name} occurs at ${second} s`,
      cue !== undefined && nclose(cue.time, second, 1e-12),
    );
  }
  TestValidator.predicate(
    "surface swim has no ground contacts",
    swim.contacts.length === 0,
  );
  if (index !== undefined)
    TestValidator.predicate(
      "the crawl reports its measured coordination index",
      swim.variations.some(
        (variation) =>
          variation.key === "swim.crawl.coordination" &&
          nclose(variation.value, index, 1e-12),
      ),
    );
}
