import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./AutoMovieCompiler";

test("launch and elapsed-time queries agree on a gravity-only endpoint and reject unreachable marks", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const from = { x: 2, y: 9.80665 / 2, z: -1 };
    const to = { x: 5, y: 0, z: 3 };
    for (const constraint of ["total", "horizontal"] as const) {
      const launch = compiler.motion.physics.ballistic({ from, to, speed: 5, constraint });
      assert.ok(launch.success);
      assert.ok(nclose(launch.value.time, 1, 1e-12));
      const read = compiler.motion.physics.ballistic({ from, velocity: launch.value.velocity, time: launch.value.time });
      assert.deepEqual(read, launch);
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(nclose(launch.value.position[axis], to[axis], 1e-12));
    }
    const fall = compiler.motion.physics.freeFallTime(from.y);
    assert.ok(fall.success && nclose(fall.value, 1, 1e-12));
    assert.ok(!compiler.motion.physics.freeFallTime(-1).success);
    assert.ok(!compiler.motion.physics.ballistic({ from, to, speed: 1, constraint: "total" }).success);
    assert.ok(!compiler.motion.physics.ballistic({ from, velocity: to, time: -1 }).success);
  } finally {
    compiler.close();
  }
});
