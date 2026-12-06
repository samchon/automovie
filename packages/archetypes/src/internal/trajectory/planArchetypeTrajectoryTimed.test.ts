import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { planArchetypeTrajectoryTimed } from "./planArchetypeTrajectoryTimed";

// 8 m along +x in 2 s.
const SAMPLES: readonly AutoMovieArchetypeTrajectory.ISample[] = [
  { time: 0, x: 0, z: 0 },
  { time: 1, x: 4, z: 0 },
  { time: 2, x: 8, z: 0 },
];

test("plans timed samples as a timed trajectory over their span", (): void => {
  const plan = planArchetypeTrajectoryTimed("drone", SAMPLES);
  assert.deepEqual(plan.trajectory, { kind: "timed", samples: SAMPLES });
  assert.ok(Math.abs(plan.end - 2) <= 1e-12, `${plan.end}`);
  assert.ok(Math.abs(plan.length - 8) <= 1e-12, `${plan.length}`);
});

test("refuses samples that do not run forward in time under the archetype's name", (): void => {
  assert.throws(() => planArchetypeTrajectoryTimed("drone", [{ time: 0, x: 0, z: 0 }, { time: 0, x: 4, z: 0 }]), {
    name: "AutoMovieArchetypeRefusal",
    kind: "parameter",
    archetype: "drone",
    axis: "samples[1].time",
  });
});
