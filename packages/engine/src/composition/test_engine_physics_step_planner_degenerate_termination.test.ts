import {
  AutoMovieEngineCompositionContact,
  AutoMovieEngineStepPlanner as Planner,
} from "@automovie/engine";
import type {
  IAutoMovieResolveContactEvents,
  IAutoMovieStepPlanner,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalModelFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalModelFixtures";
import { PhysicalSupportFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalSupportFixtures";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * Step planning and contact search terminate at their numerical limits.
 *
 * Scenarios:
 *
 * 1. A step planner over [1e20, 1e20 + 1e6] s, where doubles lie 16384 s apart,
 *    sampling at 120 Hz, whose period no longer moves the clock, is refused;
 *    the same planner over [0, 2] s schedules a swing and replays its departure.
 * 2. A weapon resting inside a wall and live from 1e7 + 0.3 s, past 2^23 s where
 *    adjacent doubles lie farther apart (1.86e-9 s) than the scan's 1e-9 s
 *    resolution, on a 1/120 s grid from 1e7 s, is reported against the wall at
 *    its first live second: the halving toward an unmeasured clear end stops at
 *    adjacent doubles.
 * 3. A contact span to an infinite end, and a step (1e-20 s) whose count over one
 *    second passes 2^53, are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes finite iterators for representable steps and explicit refusal of invalid grids.
 * @evidence contracts/development/testing.md#behavioral-verification Schedules normal and unrepresentable 120 Hz spans and resolves an already-touching late collider near adjacent doubles, then supplies infinite and excessive grids.
 * @evidence contracts/development/testing.md#independent-expectations At 1e20 s neighboring floats are 16384 s apart and cannot advance a 120 Hz period. A known late live time fixes contact, while interval count past 2^53 is invalid.
 */
export function test_engine_physics_step_planner_degenerate_termination(): void {
  // 1. A clock period under the time resolution.
  const pattern: IAutoMovieStepPlanner.IInput["pattern"] =
    PhysicalSupportFixtures.body(PhysicalModelFixtures.quadrupod(), 0).balance!
      .pattern;
  function planner(start: number, span: number): IAutoMovieStepPlanner {
    return new Planner({
      pattern,
      start,
      end: start + span,
      rate: 120,
      desired: (
        seconds: number,
      ): Record<string, IAutoMovieStepPlanner.IPlacement> =>
        Object.fromEntries(
          pattern.limbs.map(
            (
              limb: (typeof pattern.limbs)[number],
            ): [string, IAutoMovieStepPlanner.IPlacement] => [
              limb.bone,
              {
                point: [seconds - start, limb.offset.left],
                yaw: 0,
                pitch: 0,
                clearance: 0,
              },
            ],
          ),
        ),
      heading: (): number => 0,
      reservations: [],
      duration: 0.2,
      threshold: 0.1,
      height: 0.04,
      maximumStride: 0.6,
      overlap: 0,
      reservationMargin: 0,
      margin: 0,
      yawLever: 0,
      pitchLever: 0,
      alternationWindow: 0,
    });
  }
  TestValidator.predicate(
    "a period that no longer moves the clock is refused",
    throwsError((): unknown => planner(1e20, 1e6), "resolution"),
  );
  const normal: IAutoMovieStepPlanner = planner(0, 2);
  const first: IAutoMovieStepPlanner.IStep = normal.steps[0]!;
  TestValidator.equals(
    "the normal schedule starts with a swing",
    first?.kind,
    "swing",
  );
  const departure: IAutoMovieStepPlanner.IState = normal.prepareAt(first.bone)(
    first.start,
  );
  TestValidator.equals(
    "the first step replays as a swing",
    departure.phase,
    "swing",
  );
  TestValidator.predicate(
    "the swing departs from the initial placement within 1 nm",
    Math.abs(departure.placement.point[0]) <= 1e-9,
  );

  // 2. A late-live weapon past 2^23 s.
  const from: number = 1e7;
  const live: number = from + 0.3;
  const inside: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  function prepare(step: number): (
    start: number,
    end: number,
  ) => IAutoMovieResolveContactEvents.IEvent[] {
    return AutoMovieEngineCompositionContact.prepareResolveEvents({
      weapons: [
        {
          id: "fist",
          owner: "S",
          radius: 0.05,
          start: live,
          position: (): IAutoMovieVector3 => inside,
        },
      ],
      bodies: [
        { id: "wall", distance: (p: IAutoMovieVector3): number => -p.x },
      ],
      step,
    });
  }
  const resolve = prepare(1 / 120);
  const events: IAutoMovieResolveContactEvents.IEvent[] =
    resolve(from, from + 1);
  TestValidator.predicate(
    "a late-live weapon past 2^23 s touches at its first live second",
    events.length === 1 &&
      events[0]!.against === "wall" &&
      events[0]!.time === live,
  );

  // 3. Unbounded and uncountable grids.
  TestValidator.predicate(
    "an infinite span end is refused",
    throwsError((): unknown => resolve(from, Infinity), "safe-integer count"),
  );
  TestValidator.predicate(
    "a step count past 2^53 is refused",
    throwsError(
      (): unknown => prepare(1e-20)(from, from + 1),
      "safe-integer count",
    ),
  );
}
