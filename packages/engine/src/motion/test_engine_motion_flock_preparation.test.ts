import { AutoMovieEngineMotionCrowd as Crowd } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Flock reads replay the prepared take without resampling its environment.
 *
 * Scenarios:
 * 1. Two agents share one goal and obstacle read on each of three intervals.
 * 2. Out-of-order and mutated reads preserve the seeded trajectory.
 * 3. Invalid zones, speed, turn and duration identify their respective axis.
 */
export function test_engine_motion_flock_preparation(): void {
  let goals = 0,
    obstacles = 0;
  const props: Crowd.IFlock = {
    agents: [0, 2].map((y) => ({
      at: { x: 0, y, z: 0 },
      velocity: { x: 0, y: 0, z: 1 },
    })),
    goal: () => {
      ++goals;
      return { x: 5, y: 1, z: 3 };
    },
    obstacles: [
      {
        radius: 0.5,
        centre: () => {
          ++obstacles;
          return { x: 0, y: 0, z: 8 };
        },
      },
    ],
    repulsion: 1,
    orientation: 4,
    attraction: 6,
    speed: 1,
    turn: 90,
    vision: 360,
    noise: 4,
    seed: "birds",
    start: 0,
    end: 0.25,
  };
  const result = Crowd.flock(props);
  if (!result.success) throw new Error(result.fix);
  const track = result.value.agents[0]!;
  const expected = track.at(0.18).transform.position;
  track.at(0.18).transform.position.x = 900;
  track.at(-1);
  result.value.milling(0.21);
  TestValidator.predicate(
    "independent sample",
    vclose(track.at(0.18).transform.position, expected),
  );
  TestValidator.predicate(
    "one read per interval",
    goals === 3 && obstacles === 3,
  );
  const replay = Crowd.flock(props);
  if (!replay.success) throw new Error(replay.fix);
  TestValidator.predicate(
    "same seed",
    vclose(
      replay.value.agents[0]!.at(0.18).transform.position,
      expected,
      1e-12,
    ),
  );
  for (const [axis, value] of [
    ["orientation", 0],
    ["attraction", 2],
    ["speed", 0],
    ["turn", 0],
    ["end", 0],
  ] as const) {
    const failure = Crowd.flock({ ...props, [axis]: value });
    TestValidator.predicate(
      "refused " + axis,
      !failure.success && failure.axis === axis && failure.feasible !== null,
    );
  }
}
