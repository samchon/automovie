import { AutoMovieEngineMotionTrajectory } from "@automovie/engine";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionTrajectoryInterval,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Read retained fixed intervals on their stored knot clock.
 *
 * Scenarios:
 *
 * 1. Just before 1.2 s the prior interval holds. At 1.2 s the next one holds.
 * 2. Exterior queries select the first and event-shortened last intervals.
 * 3. Endpoint states and rates match x = t² and dx/dt = 2t.
 * 4. Repeated reads own their endpoint vectors.
 * 5. Interior samples match a cubic on both regular and shortened intervals.
 * 6. A large linear rate keeps its finite integral between knots.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the exact seam, exterior reads, analytic endpoints, interior cubics, ownership, and large rates.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public trajectory integration and reads interval and state across a decimal knot, an event stop, and a step with a large rate.
 * @evidence contracts/development/testing.md#independent-expectations Uses the authored grid, the event at 1.25 s, and closed forms for the quadratic, the cubic, and the integral of the large linear rate.
 */
export function test_engine_motion_trajectory_interval(): void {
  const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
      f: (t: number): IAutoMovieIntegrateMotionTrajectory.IRate => ({
        dx: [2 * t, 2 - 6 * (t - 1) + 12 * (t - 1) ** 2],
      }),
      x0: [1, 1],
      start: 1,
      end: 1.35,
      h: 0.1,
      events: [{ g: (t: number): number => t - 1.25 }],
    });
  const interval: NonNullable<typeof trajectory.interval> =
    trajectory.interval!;
  const knot: number = trajectory.times[2]!;
  const before: IAutoMovieMotionTrajectoryInterval = interval(
    knot - Number.EPSILON,
  );
  const seam: IAutoMovieMotionTrajectoryInterval = interval(knot);
  TestValidator.predicate(
    "the following interval owns the exact stored knot",
    knot === 1.2 &&
      before.end === knot &&
      seam.start === knot &&
      trajectory
        .at(knot)
        .x.every((value: number, index: number): boolean =>
          nclose(value, seam.startState[index]!, 0),
        ),
  );

  const first: IAutoMovieMotionTrajectoryInterval = interval(0);
  const last: IAutoMovieMotionTrajectoryInterval = interval(2);
  const terminal: IAutoMovieMotionTrajectoryInterval = interval(trajectory.end);
  TestValidator.predicate(
    "exterior reads hold the endpoint intervals through the event stop",
    first.start === 1 &&
      first.end === trajectory.times[1] &&
      trajectory.stopped === 0 &&
      nclose(trajectory.end, 1.25, 1e-12) &&
      last.start === knot &&
      terminal.start === last.start &&
      terminal.end === last.end &&
      last.end === trajectory.end,
  );
  TestValidator.predicate(
    "retained states and rates match the quadratic",
    [first, before, seam, last].every(
      (data: IAutoMovieMotionTrajectoryInterval): boolean =>
        nclose(data.startState[0]!, data.start ** 2, 1e-12) &&
        nclose(data.endState[0]!, data.end ** 2, 1e-12) &&
        nclose(data.first[0]!, 2 * data.start, 1e-12) &&
        nclose(data.last[0]!, 2 * data.end, 1e-12),
    ) &&
      nclose(trajectory.at(0).x[0]!, 1, 1e-12) &&
      nclose(trajectory.at(knot).x[0]!, 1.2 ** 2, 1e-12) &&
      nclose(trajectory.at(2).x[0]!, 1.25 ** 2, 1e-12),
  );

  const again: IAutoMovieMotionTrajectoryInterval = interval(knot);
  TestValidator.predicate(
    "interval reads own all endpoint vectors",
    again.startState !== seam.startState &&
      again.endState !== seam.endState &&
      again.first !== seam.first &&
      again.last !== seam.last,
  );
  TestValidator.predicate(
    "the cubic uses the actual elapsed seconds in each interval",
    [1.03125, 1.1875, 1.21875, 1.234375].every((t: number): boolean => {
      const s: number = t - 1;
      const x: number[] = trajectory.at(t).x;
      return (
        nclose(x[0]!, t ** 2, 1e-12) &&
        nclose(x[1]!, 1 + 2 * s - 3 * s ** 2 + 4 * s ** 3, 1e-12)
      );
    }),
  );

  const speed: number = 6e307;
  const large: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
      f: (t: number): IAutoMovieIntegrateMotionTrajectory.IRate => ({
        dx: [speed * (1 - t / 2)],
      }),
      x0: [0],
      start: 0,
      end: 4,
      h: 4,
    });
  TestValidator.predicate(
    "finite reads where the unweighted tangent would overflow",
    [1, 2, 3].every((t: number): boolean =>
      nclose(large.at(t).x[0]! / speed, t - (t * t) / 4, 1e-12),
    ),
  );
}
