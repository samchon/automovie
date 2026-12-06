import { AutoMovieEngineMotionCrowd as Crowd } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Rate-limited flock motion accumulates turns over each actual interval.
 *
 * Scenarios:
 * 1. Twelve agents turn at 30 degrees per second over two 100 ms intervals and one 50 ms interval.
 * 2. Out-of-order seeks preserve positions and velocities, with zero velocity outside the take.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the maximum turn rate, full and partial intervals, and held samples outside the take.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public flock kernel with separated agents and a goal beyond their turn limit, then reads each prepared track out of order.
 * @evidence contracts/development/testing.md#independent-expectations A turn rate of 30 degrees per second produces cumulative headings of 3, 6 and 7.5 degrees. The expected positions integrate the corresponding constant velocity over each elapsed interval.
 */
export function test_engine_motion_flock_turn_limit(): void {
  const result = Crowd.flock({
    agents: Array.from({ length: 12 }, (_, i) => ({
      at: { x: 2 * i, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 1 },
    })),
    goal: () => ({ x: 50, y: 0, z: 0 }),
    lead: 1,
    repulsion: 0.1,
    orientation: 0.2,
    attraction: 0.5,
    speed: 2,
    turn: 30,
    vision: 360,
    noise: 0,
    seed: "flock turn limit",
    start: 0,
    end: 0.25,
  });
  if (!result.success) throw new Error(result.fix);
  const velocities = [3, 6, 7.5].map((degrees) => {
    const radians = (degrees * Math.PI) / 180;
    return { x: 2 * Math.sin(radians), y: 0, z: 2 * Math.cos(radians) };
  });
  const stopped = { x: 0, y: 0, z: 0 };
  const seeks = [
    { time: 0.25, travel: [0.1, 0.1, 0.05], interval: 2 },
    { time: 0.15, travel: [0.1, 0.05, 0], interval: 1 },
    { time: -1, travel: [0, 0, 0], interval: null },
    { time: 0.05, travel: [0.05, 0, 0], interval: 0 },
    { time: 1, travel: [0.1, 0.1, 0.05], interval: null },
  ];
  for (const { time, travel, interval } of seeks) {
    const dx = velocities.reduce((sum, v, i) => sum + v.x * travel[i]!, 0);
    const dz = velocities.reduce((sum, v, i) => sum + v.z * travel[i]!, 0);
    for (const [i, track] of result.value.agents.entries()) {
      const sample = track.at(time);
      TestValidator.predicate(
        `agent ${i} position at ${time}`,
        vclose(sample.transform.position, { x: 2 * i + dx, y: 0, z: dz }, 1e-12),
      );
      TestValidator.predicate(
        `agent ${i} velocity at ${time}`,
        vclose(
          sample.velocity,
          interval === null ? stopped : velocities[interval]!,
          1e-12,
        ),
      );
    }
  }
}
