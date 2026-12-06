import { AutoMovieEngineMotionCrowd } from "@automovie/engine";
import type {
  IAutoMovieCrowdAgent,
  IAutoMovieSteerCrowd,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Motion callback reads of an unreached moving obstacle stay on the planning clock.
 *
 * Scenarios:
 *
 * 1. A box far outside the walker's steering horizon moves without changing
 *    the walker's position, velocity or contacts.
 * 2. One integration step reads the box at the initial, two middle and two
 *    final stages, with both neighbouring velocity reads at each stage. It
 *    then reads the initial and final contact knots. Playback reads no motion.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls native crowd steering with and without one moving box, samples the two trajectories and observes the typed placement callback's complete clock.
 * @evidence contracts/development/testing.md#independent-expectations At a distance above 90 m the box is beyond the reach of the one-second horizon even with the walker's speed cap and the box moving at 1 m/s. The stages follow one Runge–Kutta step and its retained end derivative. Velocity uses a centred millisecond difference, and reported contacts use the two retained knots.
 * @evidence contracts/development/common.md#meaningful-documentation Names the far obstacle, integration and contact clocks, and playback without new obstacle reads.
 */
export function test_engine_steer_crowd_moving_obstacle_preserves_clock(): void {
  const step: number = 0.25;
  const props: IAutoMovieSteerCrowd.IProps = {
    agents: [
      {
        at: { x: 0, y: 0, z: 0 },
        goal: { x: 0, y: 0, z: 10 },
        radius: 0.3,
        speed: 1,
        start: 0,
      },
    ],
    start: 0,
    end: step,
    step,
    law: { horizon: 1, relaxation: 0.5 },
  };
  const reads: number[] = [];
  const clear: IAutoMovieSteerCrowd.IResult =
    AutoMovieEngineMotionCrowd.steer(props);
  const far: IAutoMovieSteerCrowd.IResult = AutoMovieEngineMotionCrowd.steer({
    ...props,
    obstacles: [
      {
        footprint: [
          { x: -1, y: 0, z: -1 },
          { x: 1, y: 0, z: -1 },
          { x: 1, y: 0, z: 1 },
          { x: -1, y: 0, z: 1 },
        ],
        motion: (time: number): IAutoMovieCrowdAgent.IObstaclePlacement => {
          reads.push(time);
          return { position: { x: 100 + time, y: 0, z: 0 }, yaw: 0 };
        },
      },
    ],
  });
  const expected: number[] = [0, step / 2, step / 2, step, step].flatMap(
    (time: number): number[] => [time, time - 0.0005, time + 0.0005],
  );
  expected.push(0, step);
  TestValidator.equals(
    "one obstacle read sequence",
    reads.length,
    expected.length,
  );
  TestValidator.predicate(
    "stage positions, centred velocities and contact knots in order",
    reads.every((time, index) => nclose(time, expected[index]!, 1e-14)),
  );

  for (const time of [0, step / 2, step, step / 2]) {
    const unobstructed: IAutoMovieCrowdAgent.ITrajectorySample =
      clear.trajectories[0]!.at(time);
    const distant: IAutoMovieCrowdAgent.ITrajectorySample =
      far.trajectories[0]!.at(time);
    TestValidator.predicate(
      `distant obstacle leaves the trajectory at ${time}s clear`,
      vclose(distant.position, unobstructed.position, 1e-12) &&
        vclose(distant.velocity, unobstructed.velocity, 1e-12),
    );
  }
  TestValidator.equals("no distant obstacle contact", far.contacts, []);
  TestValidator.equals(
    "playback keeps the preparation reads",
    reads.length,
    expected.length,
  );
}
