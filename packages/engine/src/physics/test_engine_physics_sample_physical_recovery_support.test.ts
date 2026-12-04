import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMoviePhysicalRecoveryState } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_physics_sample_physical_recovery_support(): void {
  const first =
    AutoMovieEnginePhysics.prepareSamplePhysicalRecoverySupport("first");
  const second =
    AutoMovieEnginePhysics.prepareSamplePhysicalRecoverySupport("second");
  const state: IAutoMoviePhysicalRecoveryState = {
    last: "supported",
    offsets: {},
    steps: [
      {
        bone: "first",
        kind: "swing",
        start: 0.3,
        end: 0.6,
        from: { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 },
        to: { point: [0.2, 0], yaw: 0, pitch: 0, clearance: 0 },
        resolved: { time: 1, status: "landed" },
      },
      {
        bone: "second",
        kind: "swing",
        start: 2,
        end: 2.3,
        from: { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 },
        to: { point: [0.2, 0], yaw: 0, pitch: 0, clearance: 0 },
        resolved: { time: 2.6, status: "failed" },
      },
    ],
    landings: [
      {
        bone: "first",
        time: 1,
        position: { x: 0.2, y: 0, z: 0 },
        offset: { x: 0.2, y: 0, z: 0 },
        rootOffset: { x: 0.1, y: 0, z: 0 },
      },
    ],
    handoffs: [{ bone: "first", time: 1.2 }],
  };
  assert.ok(
    first(state, 0.8).active && first(state, 0.8).offset.x === 0,
    "planned time cannot invent an early landing",
  );
  assert.ok(
    !first(state, 1.1).active &&
    first(state, 1.1).offset.x === 0.2 &&
    second(state, 1.1).offset.x === 0.1,
    "completed landing retains endpoint and body goal adjustments",
  );
  assert.ok(
    first(state, 1.3).offset.x === 0.1 &&
    second(state, 2.5).active &&
    !second(state, 2.6).active,
    "authored handoff and actual timeout end their ownership",
  );
}
