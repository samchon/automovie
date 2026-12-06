import { AutoMovieMotionFlock } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * The group template exposes its members and their film interval.
 *
 * Scenarios:
 * 1. A one-member school produces a plan starting at the requested film second.
 * 2. An empty school returns the kernel's actionable refusal.
 */
export function test_motions_flock_plan(): void {
  const props = {
    agents: [{ at: { x: 1, y: 2, z: 3 }, velocity: { x: 0, y: 0, z: 1 } }],
    repulsion: 1,
    orientation: 2,
    attraction: 4,
    speed: 1,
    turn: 90,
    vision: 360,
    noise: 0,
    seed: "take",
    start: 9,
    end: 10,
  };
  const result = AutoMovieMotionFlock.plan(props);
  if (!result.success) throw new Error(result.fix);
  TestValidator.predicate(
    "member and cue",
    result.value.agents.length === 1 &&
      result.value.agents[0]!.start === 9 &&
      result.value.agents[0]!.end === 10,
  );
  const empty = AutoMovieMotionFlock.plan({ ...props, agents: [] });
  TestValidator.predicate(
    "empty group",
    !empty.success && empty.type === "agents" && empty.axis === "agents",
  );
}
