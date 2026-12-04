import { AutoMovieEnginePhysicalStepPlanner } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_physics_simulation_steps(): void {
  assert.deepEqual(
    AutoMovieEnginePhysicalStepPlanner.plan(0, 30, 10),
    {
    steps: 30,
    snapshots: [10, 20, 30],
},
    "fresh",
  );
  assert.deepEqual(
    AutoMovieEnginePhysicalStepPlanner.plan(0, 25, 10),
    {
    steps: 25,
    snapshots: [10, 20],
},
    "between",
  );
  assert.deepEqual(
    AutoMovieEnginePhysicalStepPlanner.plan(0, 10, 10),
    {
    steps: 10,
    snapshots: [10],
},
    "on",
  );
  assert.deepEqual(
    AutoMovieEnginePhysicalStepPlanner.plan(0, 5, 10),
    {
    steps: 5,
    snapshots: [],
},
    "before",
  );
  assert.deepEqual(
    AutoMovieEnginePhysicalStepPlanner.plan(20, 30, 10),
    {
    steps: 10,
    snapshots: [30],
},
    "resumed",
  );
  assert.deepEqual(
    AutoMovieEnginePhysicalStepPlanner.plan(24, 30, 1),
    {
    steps: 6,
    snapshots: [25, 26, 27, 28, 29, 30],
},
    "every",
  );
  assert.deepEqual(
    AutoMovieEnginePhysicalStepPlanner.plan(30, 30, 10),
    {
    steps: 0,
    snapshots: [],
},
    "end",
  );
}
