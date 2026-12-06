import { AutoMovieEngineMotionCrowd } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Parallel agents conserve their spacing and polarization.
 *
 * Scenarios:
 * 1. Two aligned agents separated vertically fly through a partial final step.
 * 2. Reading outside the take holds the endpoint at rest.
 */
export function test_engine_motion_flock_parallel(): void {
  const velocity = { x: 0, y: 0, z: 1 };
  const result = AutoMovieEngineMotionCrowd.flock({
    agents: [0, 2].map((y) => ({ at: { x: 0, y, z: 0 }, velocity })),
    repulsion: 1,
    orientation: 4,
    attraction: 8,
    vision: 360,
    speed: 2,
    turn: 90,
    noise: 0,
    start: 2,
    end: 2.35,
    seed: "school",
  });
  if (!result.success) throw new Error(result.fix);
  for (const t of [2, 2.175, 2.35, 2.5]) {
    const z = 2 * (Math.min(t, 2.35) - 2);
    for (const [index, agent] of result.value.agents.entries())
      TestValidator.predicate(
        "parallel track",
        vclose(agent.at(t).transform.position, { x: 0, y: index * 2, z }),
      );
    TestValidator.predicate(
      "polarization",
      Math.abs(result.value.polarization(t) - 1) < 1e-10,
    );
  }
  TestValidator.predicate(
    "held end",
    vclose(result.value.agents[0]!.at(3).velocity, { x: 0, y: 0, z: 0 }),
  );
}
