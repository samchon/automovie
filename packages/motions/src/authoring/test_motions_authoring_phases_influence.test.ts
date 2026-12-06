import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * The phases' influence weighs a modifier over two of their instants: 0
 * outside its window, its peak between the ramps, and minimum-jerk on each
 * ramp, so the weight and its first two derivatives are continuous at all
 * four corners.
 *
 * Scenarios, on a reach with a 0.2 s wait, a 0.6 s approach, a 0.5 s hold and
 * a 0.4 s release:
 *
 * 1. An influence from `approach` to `release` with no ramps or peak given
 *    spans 0.2 to 1.3 s, ramps over 0.1 of the window each way and peaks at 1.
 * 2. Its weight is 0 before, at and after the window's ends, 1 on the
 *    plateau, and one half of the peak at each ramp's midpoint.
 * 3. At each of the four corners the weight's first and second derivatives,
 *    by finite differences on the ramp's side, vanish against the ramp's own
 *    scale (the flat side's are 0).
 * 4. A peak of 0.6 with no rise steps the weight to 0.6 at the window's
 *    opening and keeps it there until the fall.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the defaults, the values, the corner smoothness and the step.
 * @evidence contracts/development/testing.md#behavioral-verification Builds an influence from a performer's phases and reads its weight over time.
 * @evidence contracts/development/testing.md#independent-expectations The ramp shares and the half-peak midpoints follow from the window and the minimum-jerk profile's symmetry; the corner derivatives of 10u³ − 15u⁴ + 6u⁵ vanish at u = 0 and u = 1.
 */
export async function test_motions_authoring_phases_influence(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    motionActionContext(body, {}),
    { delay: 0.2, approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const from: number = phases.time("approach");
  const to: number = phases.time("release");
  const window: number = to - from;

  const influence: IAutoMovieMotionInfluence = phases.influence({
    start: "approach",
    end: "release",
  });
  TestValidator.predicate(
    "the defaults span the instants with 0.1 ramps and a peak of 1",
    nclose(from, 0.2) &&
      nclose(to, 1.3) &&
      influence.start === from &&
      influence.end === to &&
      nclose(influence.rise, 0.1 * window) &&
      nclose(influence.fall, 0.1 * window) &&
      influence.peak === 1,
  );

  const weight = AutoMovieEngineMotionStack.prepareWeight(influence);
  TestValidator.predicate(
    "the weight is 0 outside the window, the peak inside, half at each ramp's midpoint",
    weight(0) === 0 &&
      weight(from) === 0 &&
      weight(to) === 0 &&
      weight(phases.end) === 0 &&
      weight((from + to) / 2) === 1 &&
      nclose(weight(from + influence.rise / 2), 0.5) &&
      nclose(weight(to - influence.fall / 2), 0.5),
  );

  // Each corner is approached from the ramp's side: a step of h = 1e-5 of the
  // ramp leaves the first derivative 10·peak·(h/r)²/r and the second
  // 60·peak·(h/r)/r², both below 1e-3 of the ramp's own scale.
  const corners: readonly [string, number, number, number][] = [
    ["the rise's opening", from, 1, influence.rise],
    ["the rise's close", from + influence.rise, -1, influence.rise],
    ["the fall's opening", to - influence.fall, 1, influence.fall],
    ["the fall's close", to, -1, influence.fall],
  ];
  for (const [name, corner, side, ramp] of corners) {
    const h: number = 1e-5 * ramp;
    const w0: number = weight(corner);
    const w1: number = weight(corner + side * h);
    const w2: number = weight(corner + 2 * side * h);
    TestValidator.predicate(
      `the weight is C² at ${name}`,
      Math.abs((w1 - w0) / h) <= 1e-3 / ramp &&
        Math.abs((w2 - 2 * w1 + w0) / (h * h)) <= 1e-3 / (ramp * ramp),
    );
  }

  const stepped: IAutoMovieMotionInfluence = phases.influence({
    start: "approach",
    end: "release",
    rise: 0,
    peak: 0.6,
  });
  const step = AutoMovieEngineMotionStack.prepareWeight(stepped);
  TestValidator.predicate(
    "no rise steps the weight to its peak at the opening",
    step(from) === 0.6 &&
      step(from + 0.5 * window) === 0.6 &&
      step(from - 1e-9) === 0,
  );
}
