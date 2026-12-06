import type { IAutoMoviePhysicalRecoveryState } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSamplePhysicalRecoverySupport } from "./prepareSamplePhysicalRecoverySupport";

describe("prepareSamplePhysicalRecoverySupport", () => {
  it("uses recorded landing, handoff and failure times at their boundaries", () => {
    const left = prepareSamplePhysicalRecoverySupport("left");
    const right = prepareSamplePhysicalRecoverySupport("right");
    const from = { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 } as const;
    const state: IAutoMoviePhysicalRecoveryState = {
      last: "supported",
      offsets: {},
      steps: [
        {
          bone: "left", kind: "swing", start: 0.25, end: 0.5,
          from: { ...from, point: [0, 0] },
          to: { ...from, point: [0.25, 0] },
          resolved: { time: 1, status: "landed" },
        },
        {
          bone: "right", kind: "swing", start: 2, end: 2.25,
          from: { ...from, point: [0, 0] },
          to: { ...from, point: [0.25, 0] },
          resolved: { time: 2.5, status: "failed" },
        },
      ],
      landings: [{
        bone: "left", time: 1, position: point(0.25),
        offset: point(0.25), rootOffset: point(0.125),
      }],
      handoffs: [{ bone: "left", time: 1.25 }],
    };
    // A swing is active until its resolution; the landed foot keeps its own
    // offset until the handoff, after which both read the root offset.
    for (const [sampler, time, active, x] of [
      [left, 0.75, true, 0],
      [left, 1, false, 0.25],
      [right, 1, false, 0.125],
      [left, 1.25, false, 0.125],
      [right, 2.375, true, 0.125],
      [right, 2.5, false, 0.125],
    ] as const) {
      const result = sampler(state, time);
      assert.equal(result.active, active);
      for (const [key, value] of [["x", x], ["y", 0], ["z", 0]] as const)
        assert.ok(Math.abs(result.offset[key] - value) <= 1e-12, `${time} ${key}: ${result.offset[key]}`);
    }
  });
});

function point(x = 0, y = 0, z = 0): { x: number; y: number; z: number } {
  return { x, y, z };
}
