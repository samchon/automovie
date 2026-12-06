import { archetypeTrajectoryPlan } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeTrajectoryPlan";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeManoeuvre } from "../../core/AutoMovieArchetypeManoeuvre";
import { facingManoeuvreArchetype } from "./facingManoeuvreArchetype";

// The 0.125 s search step is refined to 2^-40 of itself.
const WINDOW: number = 0.125 * 2 ** -40 + 32 * Number.EPSILON;

test("opens one window per turn at the same local headings", (): void => {
  // Spinning once a second, the root sees +X within 30 +/- 30 degrees from 1/12 to 1/4 of each turn.
  const spinning = archetypeTrajectoryPlan(
    () => ({ x: 0, y: 0, z: 0 }),
    (t: number): number => 360 * t,
  );
  const windows: AutoMovieArchetypeManoeuvre.IWindow[] = facingManoeuvreArchetype(
    spinning,
    { x: 1, y: 0, z: 0 },
    30,
    30,
    0,
    2,
    0.125,
  );
  assert.equal(windows.length, 2);
  for (const [turn, window] of windows.entries()) {
    assert.ok(Math.abs(window.from - (turn + 1 / 12)) <= WINDOW, `from ${window.from}`);
    assert.ok(Math.abs(window.to - (turn + 1 / 4)) <= WINDOW, `to ${window.to}`);
  }
});
